import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const patch: Record<string, unknown> = {};
    if (body.stock_qty !== undefined) patch.stock_qty = Math.max(0, Math.min(9999, Math.floor(Number(body.stock_qty))));
    if (body.active !== undefined) patch.active = Boolean(body.active);
    if (body.price_ksh !== undefined) patch.price_ksh = Math.max(0, Math.floor(Number(body.price_ksh)));
    if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.from("store_products").update(patch).eq("id", id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ product: data });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update product" }, { status: 500 });
  }
}
