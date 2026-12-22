"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Search, Check, XCircle, RefreshCw } from "lucide-react";
import { formatKsh } from "@/data/catalog";
import { Logo } from "@/components/Storefront";

interface TrackOrder {
  order_code: string;
  customer_name: string;
  delivery_zone: string;
  items: { sku: string; name: string; qty: number; priceKsh: number; edition?: string }[];
  subtotal_ksh: number;
  delivery_fee_ksh: number;
  total_ksh: number;
  payment_method: string;
  status: "New" | "Packed" | "Dispatched" | "Delivered" | "Cancelled";
  created_at: string;
}

const STEPS = [
  { key: "New", label: "Order Placed", note: "Received by the atelier" },
  { key: "Packed", label: "Crafted & Packed", note: "Checked, wrapped in ivory tissue" },
  { key: "Dispatched", label: "With Nairobi Rider", note: "On its way / with courier" },
  { key: "Delivered", label: "Delivered", note: "Enjoy your Kora piece" },
];

const DEMO = ["KRS-8401", "KRS-8402", "KRS-8403"];

function Tracker() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [order, setOrder] = useState<TrackOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const lookup = useCallback(async (c: string, silent = false) => {
    const q = c.trim().toUpperCase();
    if (!q) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/track?code=" + encodeURIComponent(q), { cache: "no-store" });
      const j = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(j.error ?? "Not found");
      } else {
        setOrder(j.order);
        setError(null);
        setUpdatedAt(new Date());
      }
    } catch {
      if (!silent) setError("Could not reach the studio. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = params.get("code");
    if (initial) lookup(initial);
  }, [params, lookup]);

  useEffect(() => {
    if (!order) return;
    const t = window.setInterval(() => lookup(order.order_code, true), 8000);
    return () => window.clearInterval(t);
  }, [order, lookup]);

  const stepIdx = order ? STEPS.findIndex((s) => s.key === order.status) : -1;
  const cancelled = order?.status === "Cancelled";

  return (
    <div className="min-h-screen bg-[#F8F6F1]">
      <header className="border-b border-[#111110]/12">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 md:h-16 md:px-8">
          <Link href="/"><Logo /></Link>
          <Link href="/#shop" className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] hover:text-[#B8532A]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to shop
          </Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="border-b border-[#111110]/12 px-4 py-10 md:px-8 lg:min-h-[calc(100svh-64px)] lg:border-b-0 lg:border-r lg:py-14">
          <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#B8532A] anim-rise">Live Order Tracker</span>
          <h1 className="mt-4 font-serif text-[46px] leading-[0.92] tracking-[-0.025em] anim-rise md:text-[72px]" style={{ animationDelay: "80ms" }}>
            Where is <span className="italic">my order?</span>
          </h1>
          <p className="mt-5 max-w-[400px] text-[14px] leading-relaxed text-[#111110]/65 anim-rise" style={{ animationDelay: "160ms" }}>
            Enter the tracking code from your confirmation (e.g. KRS-8421). Status updates live from the atelier desk.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookup(code);
            }}
            className="mt-8 flex anim-rise"
            style={{ animationDelay: "240ms" }}
          >
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="KRS-8401"
              aria-label="Order tracking code"
              className="h-13 min-w-0 flex-1 border border-[#111110] bg-white px-4 py-3.5 font-mono uppercase tracking-[0.12em] outline-none"
            />
            <button disabled={loading} className="flex h-auto items-center gap-2 bg-[#111110] px-5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#F8F6F1] hover:bg-[#B8532A] disabled:opacity-60">
              <Search className="h-3.5 w-3.5" /> Track
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#111110]/50">Demo orders</span>
            {DEMO.map((d) => (
              <button
                key={d}
                onClick={() => {
                  setCode(d);
                  lookup(d);
                }}
                className="h-8 border border-[#111110]/25 px-3 font-mono text-[11px] tracking-[0.08em] transition hover:border-[#B8532A] hover:text-[#B8532A]"
              >
                {d}
              </button>
            ))}
          </div>
          {error && <p className="mt-5 border-l-2 border-[#B8532A] pl-3 text-[14px] text-[#B8532A]">{error}</p>}
        </section>

        <section className="px-4 py-10 md:px-8 lg:py-14">
          {!order ? (
            <div className="flex h-full min-h-[300px] flex-col justify-between">
              <div className="grid gap-px bg-[#111110]/12 sm:grid-cols-2">
                {STEPS.map((s, i) => (
                  <div key={s.key} className="bg-[#F8F6F1] p-5">
                    <div className="font-serif text-[44px] italic leading-none text-[#111110]/20">0{i + 1}</div>
                    <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em]">{s.label}</div>
                    <div className="mt-1 text-[13px] text-[#111110]/55">{s.note}</div>
                  </div>
                ))}
              </div>
              <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-[#111110]/45">Try a demo code to see live fulfilment</p>
            </div>
          ) : (
            <div className="anim-rise" key={order.order_code + order.status}>
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#111110] pb-5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#111110]/55">Order</div>
                  <div className="font-mono text-[36px] leading-none tracking-tight md:text-[48px]">{order.order_code}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#111110]/55">For {order.customer_name.split(" ")[0]}</div>
                  <div className={"mt-1 inline-flex items-center gap-2 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white " + (cancelled ? "bg-[#111110]" : "bg-[#B8532A]")}>
                    {!cancelled && order.status !== "Delivered" && <span className="h-1.5 w-1.5 rounded-full bg-white anim-pulse" />}
                    {cancelled ? "Cancelled" : STEPS[stepIdx]?.label}
                  </div>
                </div>
              </div>

              {cancelled ? (
                <div className="mt-6 flex items-center gap-3 border border-[#111110]/15 p-4">
                  <XCircle className="h-5 w-5" />
                  <p className="text-[14px]">This order was cancelled. Contact us on WhatsApp +254 113 196 070 for help.</p>
                </div>
              ) : (
                <ol className="mt-8 grid grid-cols-1 gap-0 sm:grid-cols-4">
                  {STEPS.map((s, i) => {
                    const done = i <= stepIdx;
                    const current = i === stepIdx;
                    return (
                      <li key={s.key} className="relative flex gap-4 pb-6 sm:flex-col sm:gap-3 sm:pb-0 sm:pr-4">
                        <div className="relative flex flex-col items-center sm:w-full sm:flex-row">
                          <span
                            className={
                              "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center border font-mono text-[11px] " +
                              (done ? "border-[#B8532A] bg-[#B8532A] text-white" : "border-[#111110]/25 bg-[#F8F6F1] text-[#111110]/40")
                            }
                          >
                            {i < stepIdx ? <Check className="h-3.5 w-3.5" /> : "0" + (i + 1)}
                            {current && <span className="absolute -inset-1.5 border border-[#B8532A]/40 anim-pulse" />}
                          </span>
                          <span className={"absolute left-4 top-8 h-[calc(100%-8px)] w-px sm:left-8 sm:top-4 sm:h-px sm:w-[calc(100%-32px)] " + (i < stepIdx ? "bg-[#B8532A]" : "bg-[#111110]/15") + (i === STEPS.length - 1 ? " hidden" : "")} />
                        </div>
                        <div>
                          <div className={"font-serif text-[18px] leading-tight " + (done ? "" : "text-[#111110]/40")}>{s.label}</div>
                          <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#111110]/50">{s.note}</div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}

              <div className="mt-8 grid gap-6 border-t border-[#111110]/12 pt-6 md:grid-cols-[1.3fr_1fr]">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#111110]/55">Items</div>
                  <ul className="mt-3 divide-y divide-[#111110]/10 border-y border-[#111110]/10">
                    {order.items.map((it, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <div className="font-serif text-[16px]">{it.name}</div>
                          <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#111110]/50">{it.sku}{it.edition ? " · " + it.edition : ""} · ×{it.qty}</div>
                        </div>
                        <span className="font-mono text-[12px]">{formatKsh(it.priceKsh * it.qty)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <dl className="space-y-2 font-mono text-[12px]">
                  <div className="flex justify-between gap-3"><dt className="text-[#111110]/55">Delivery</dt><dd className="text-right">{order.delivery_zone}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#111110]/55">Payment</dt><dd className="text-right">{order.payment_method}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#111110]/55">Placed</dt><dd className="text-right">{new Date(order.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#111110]/55">Subtotal</dt><dd>{formatKsh(order.subtotal_ksh)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#111110]/55">Delivery fee</dt><dd>{order.delivery_fee_ksh === 0 ? "Free" : formatKsh(order.delivery_fee_ksh)}</dd></div>
                  <div className="flex justify-between gap-3 border-t border-[#111110] pt-2 text-[15px]"><dt>Total</dt><dd>{formatKsh(order.total_ksh)}</dd></div>
                </dl>
              </div>
              <div className="mt-6 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-[#111110]/45">
                <RefreshCw className="h-3 w-3" /> Live · refreshes every 8s{updatedAt ? " · updated " + updatedAt.toLocaleTimeString("en-KE", { timeZone: "Africa/Nairobi" }) : ""}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F6F1]" />}>
      <Tracker />
    </Suspense>
  );
}
