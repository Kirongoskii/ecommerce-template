import { NextResponse } from "next/server";
import { getSupabaseServerClient, type StoreOrderItem } from "@/lib/supabase";
import { notifyN8nWebhook } from "@/lib/n8n";
import { DELIVERY_ZONES, PRODUCTS, CUSTOM_EDITION, deliveryFee, formatKsh } from "@/data/catalog";

export const dynamic = "force-dynamic";

function generateOrderCode(): string {
  return "KRS-" + Math.floor(8500 + Math.random() * 1400);
}

const PRICE_BY_SKU: Record<string, { name: string; price: number }> = Object.fromEntries([
  ...PRODUCTS.map((p) => [p.sku, { name: p.name, price: p.priceKsh }]),
  [CUSTOM_EDITION.sku, { name: CUSTOM_EDITION.name, price: CUSTOM_EDITION.priceKsh }],
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const supabase = getSupabaseServerClient();
    let query = supabase.from("store_orders").select("*").order("created_at", { ascending: false }).limit(200);
    if (status && status !== "All") query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ orders: data ?? [] });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const customerName = String(body.customer_name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const email = body.email ? String(body.email).trim() : null;
    const zoneInput = String(body.delivery_zone ?? "nairobi").trim();
    const address = body.address ? String(body.address).trim() : null;
    const paymentMethod = String(body.payment_method ?? "M-Pesa Express / Till").trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !phone || rawItems.length === 0) {
      return NextResponse.json({ error: "Please include your name, phone number, and at least one item." }, { status: 400 });
    }

    const zone = DELIVERY_ZONES.find((z) => z.id === zoneInput || z.label === zoneInput) ?? DELIVERY_ZONES[0];
    if (zone.id !== "pickup" && !address) {
      return NextResponse.json({ error: "Please include a delivery address." }, { status: 400 });
    }

    const items: StoreOrderItem[] = [];
    for (const it of rawItems as Record<string, unknown>[]) {
      const sku = String(it.sku ?? "");
      const known = PRICE_BY_SKU[sku];
      if (!known) continue;
      items.push({
        sku,
        name: known.name,
        qty: Math.max(1, Math.min(20, Number(it.qty ?? 1))),
        priceKsh: known.price,
        edition: it.edition ? String(it.edition) : undefined,
      });
    }
    if (items.length === 0) {
      return NextResponse.json({ error: "None of the items in your bag are available." }, { status: 400 });
    }

    const subtotal = items.reduce((s, i) => s + i.priceKsh * i.qty, 0);
    const fee = deliveryFee(zone.id, subtotal);
    const total = subtotal + fee;
    const supabase = getSupabaseServerClient();

    let inserted = null;
    let lastError = "";
    for (let attempt = 0; attempt < 5 && !inserted; attempt++) {
      const code = generateOrderCode();
      const { data, error } = await supabase
        .from("store_orders")
        .insert({
          order_code: code,
          customer_name: customerName,
          phone,
          email,
          delivery_zone: zone.label,
          address,
          items,
          subtotal_ksh: subtotal,
          delivery_fee_ksh: fee,
          total_ksh: total,
          payment_method: paymentMethod,
          status: "New",
        })
        .select()
        .single();
      if (!error) inserted = data;
      else lastError = error.message;
    }
    if (!inserted) return NextResponse.json({ error: lastError || "Could not create order" }, { status: 500 });

    // Decrement stock (best effort)
    try {
      const { data: products } = await supabase.from("store_products").select("sku, stock_qty");
      for (const item of items) {
        const row = products?.find((p) => p.sku === item.sku);
        if (row) {
          await supabase
            .from("store_products")
            .update({ stock_qty: Math.max(0, Number(row.stock_qty) - item.qty) })
            .eq("sku", item.sku);
        }
      }
    } catch {
      /* non-blocking */
    }

    const lines = items.map((i) => i.qty + "× " + i.name + (i.edition ? " (" + i.edition + ")" : "")).join(", ");
    void notifyN8nWebhook({
      event: "store.order.created",
      brand: "Kora Studio Nairobi",
      code: inserted.order_code,
      summary: inserted.order_code + " | " + customerName + " | " + formatKsh(total) + " | " + lines,
      whatsappText:
        "Hello Kora Studio! Order " + inserted.order_code + " for " + customerName + ": " + lines + ". Total " + formatKsh(total) + " (" + zone.label + " · " + paymentMethod + ").",
      data: inserted as Record<string, unknown>,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ order: inserted }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to create order" }, { status: 500 });
  }
}
