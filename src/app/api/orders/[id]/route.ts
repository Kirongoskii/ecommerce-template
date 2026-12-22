import { NextResponse } from "next/server";
import { getSupabaseServerClient, type StoreOrderStatus } from "@/lib/supabase";
import { notifyN8nWebhook } from "@/lib/n8n";

const VALID: StoreOrderStatus[] = ["New", "Packed", "Dispatched", "Delivered", "Cancelled"];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const status = String(body.status ?? "") as StoreOrderStatus;
    if (!VALID.includes(status)) return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.from("store_orders").update({ status }).eq("id", id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    void notifyN8nWebhook({
      event: "store.order.status_changed",
      brand: "Kora Studio Nairobi",
      code: data.order_code,
      summary: data.order_code + " → " + status,
      whatsappText: "Kora Studio order " + data.order_code + " is now " + status + ".",
      data: data as Record<string, unknown>,
      timestamp: new Date().toISOString(),
    });
    return NextResponse.json({ order: data });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update order" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("store_orders").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to delete order" }, { status: 500 });
  }
}
