import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = String(searchParams.get("code") ?? "").trim().toUpperCase();
    if (!/^KRS-\d{3,6}$/.test(code)) {
      return NextResponse.json({ error: "Enter a valid order code, e.g. KRS-8401." }, { status: 400 });
    }
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("store_orders")
      .select("order_code, customer_name, delivery_zone, items, subtotal_ksh, delivery_fee_ksh, total_ksh, payment_method, status, created_at")
      .eq("order_code", code)
      .maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "We couldn't find an order with code " + code + "." }, { status: 404 });
    return NextResponse.json({ order: data });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to track order" }, { status: 500 });
  }
}
