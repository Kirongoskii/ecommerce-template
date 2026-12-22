"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Download, Search, ShoppingBag, Wallet, Truck, AlertTriangle, Minus, Plus, ExternalLink } from "lucide-react";
import { formatKsh } from "@/data/catalog";
import type { StoreOrderRecord, StoreOrderStatus, StoreProductRecord } from "@/lib/supabase";

const STATUSES: StoreOrderStatus[] = ["New", "Packed", "Dispatched", "Delivered", "Cancelled"];
const NEXT: Partial<Record<StoreOrderStatus, StoreOrderStatus>> = { New: "Packed", Packed: "Dispatched", Dispatched: "Delivered" };
const LOW = 4;

const STATUS_STYLE: Record<StoreOrderStatus, string> = {
  New: "bg-[#B8532A] text-white",
  Packed: "bg-[#111110] text-[#F8F6F1]",
  Dispatched: "bg-[#1D3E8A] text-white",
  Delivered: "bg-[#2F5D3A] text-white",
  Cancelled: "bg-[#111110]/15 text-[#111110]/70",
};

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const v = r[h];
          const str = typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? "");
          return '"' + str.replace(/"/g, '""') + '"';
        })
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPage() {
  const [tab, setTab] = useState<"orders" | "inventory">("orders");
  const [orders, setOrders] = useState<StoreOrderRecord[]>([]);
  const [products, setProducts] = useState<StoreProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("All");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 2400);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [o, p] = await Promise.all([fetch("/api/orders", { cache: "no-store" }), fetch("/api/products", { cache: "no-store" })]);
      const oj = await o.json();
      const pj = await p.json();
      setOrders(oj.orders ?? []);
      setProducts(pj.products ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (o: StoreOrderRecord, status: StoreOrderStatus) => {
    setBusyId(o.id);
    try {
      const res = await fetch("/api/orders/" + o.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      setOrders((prev) => prev.map((x) => (x.id === o.id ? j.order : x)));
      showToast(o.order_code + " → " + status);
    } catch {
      showToast("Could not update " + o.order_code);
    } finally {
      setBusyId(null);
    }
  };

  const patchProduct = async (p: StoreProductRecord, patch: Partial<StoreProductRecord>) => {
    setBusyId(p.id);
    try {
      const res = await fetch("/api/products/" + p.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      setProducts((prev) => prev.map((x) => (x.id === p.id ? j.product : x)));
    } finally {
      setBusyId(null);
    }
  };

  const kpis = useMemo(() => {
    const live = orders.filter((o) => o.status !== "Cancelled");
    return {
      total: orders.length,
      revenue: live.reduce((s, o) => s + o.total_ksh, 0),
      pending: orders.filter((o) => o.status === "New" || o.status === "Packed").length,
      low: products.filter((p) => p.stock_qty <= LOW).length,
    };
  }, [orders, products]);

  const q = search.trim().toLowerCase();
  const visibleOrders = orders.filter(
    (o) =>
      (filter === "All" || o.status === filter) &&
      (!q || o.order_code.toLowerCase().includes(q) || o.customer_name.toLowerCase().includes(q) || o.phone.includes(q) || o.delivery_zone.toLowerCase().includes(q))
  );
  const visibleProducts = products.filter((p) => !q || p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));

  const fmtDate = (d: string) => new Date(d).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="min-h-screen bg-[#F8F6F1]">
      <header className="border-b border-[#111110] bg-[#111110] text-[#F8F6F1]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex h-9 w-9 items-center justify-center border border-[#F8F6F1]/25" aria-label="Back to store">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#E29A6E]">Kora Studio Nairobi · Atelier Desk</div>
              <h1 className="font-serif text-[24px] leading-tight md:text-[30px]">Orders &amp; Inventory</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/track" className="flex h-9 items-center gap-1.5 border border-[#F8F6F1]/25 px-3 font-mono text-[10px] uppercase tracking-[0.18em]">
              Tracker <ExternalLink className="h-3 w-3" />
            </Link>
            <button onClick={load} className="flex h-9 items-center gap-1.5 border border-[#F8F6F1]/25 px-3 font-mono text-[10px] uppercase tracking-[0.18em]">
              <RefreshCw className={"h-3 w-3 " + (loading ? "animate-spin" : "")} /> Refresh
            </button>
            <button
              onClick={() =>
                tab === "orders"
                  ? downloadCsv("kora-orders.csv", visibleOrders.map((o) => ({ code: o.order_code, customer: o.customer_name, phone: o.phone, zone: o.delivery_zone, items: o.items, total_ksh: o.total_ksh, payment: o.payment_method, status: o.status, created_at: o.created_at })))
                  : downloadCsv("kora-inventory.csv", visibleProducts.map((p) => ({ sku: p.sku, name: p.name, category: p.category, price_ksh: p.price_ksh, stock_qty: p.stock_qty, active: p.active })))
              }
              className="flex h-9 items-center gap-1.5 bg-[#B8532A] px-3 font-mono text-[10px] uppercase tracking-[0.18em]"
            >
              <Download className="h-3 w-3" /> CSV
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-8">
        <div className="grid grid-cols-2 gap-px border border-[#111110]/12 bg-[#111110]/12 lg:grid-cols-4">
          {[
            { l: "Total Orders", v: String(kpis.total), i: ShoppingBag },
            { l: "Revenue", v: formatKsh(kpis.revenue), i: Wallet },
            { l: "Pending Dispatch", v: String(kpis.pending), i: Truck },
            { l: "Low Stock SKUs", v: String(kpis.low), i: AlertTriangle },
          ].map((k) => (
            <div key={k.l} className="bg-[#F8F6F1] p-4 md:p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#111110]/55">{k.l}</span>
                <k.i className="h-3.5 w-3.5 text-[#B8532A]" />
              </div>
              <div className="mt-2 truncate font-serif text-[26px] leading-none md:text-[36px]">{k.v}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex border border-[#111110]">
            {(["orders", "inventory"] as const).map((t) => (
              <button key={t} onClick={() => { setTab(t); setSearch(""); }} className={"h-10 px-5 font-mono text-[10px] uppercase tracking-[0.2em] " + (tab === t ? "bg-[#111110] text-[#F8F6F1]" : "")}>
                {t === "orders" ? "Orders (" + orders.length + ")" : "Inventory (" + products.length + ")"}
              </button>
            ))}
          </div>
          <div className="flex flex-1 gap-2 md:max-w-[560px] md:justify-end">
            <label className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#111110]/40" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search code, customer, SKU…" className="h-10 w-full border border-[#111110]/20 bg-white pl-9 pr-3 outline-none focus:border-[#111110]" />
            </label>
            {tab === "orders" && (
              <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 border border-[#111110]/20 bg-white px-2 font-mono text-[11px]">
                {["All", ...STATUSES].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {tab === "orders" ? (
          <>
            <div className="mt-4 hidden overflow-x-auto border border-[#111110]/12 md:block">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#111110] font-mono text-[9px] uppercase tracking-[0.2em] text-[#F8F6F1]/80">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Delivery</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Advance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111110]/10">
                  {visibleOrders.map((o) => (
                    <tr key={o.id} className="bg-white/60 align-top">
                      <td className="px-4 py-3">
                        <Link href={"/track?code=" + o.order_code} className="font-mono text-[12px] underline-offset-2 hover:underline">{o.order_code}</Link>
                        <div className="mt-1 font-mono text-[9px] text-[#111110]/45">{fmtDate(o.created_at)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{o.customer_name}</div>
                        <div className="font-mono text-[10px] text-[#111110]/55">{o.phone}</div>
                      </td>
                      <td className="max-w-[240px] px-4 py-3 text-[12px]">
                        {o.items.map((it, i) => (
                          <div key={i}>{it.qty}× {it.name}{it.edition ? " (" + it.edition + ")" : ""}</div>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-[12px]">
                        <div>{o.delivery_zone}</div>
                        <div className="text-[#111110]/50">{o.payment_method}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[12px]">{formatKsh(o.total_ksh)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          disabled={busyId === o.id}
                          onChange={(e) => setStatus(o, e.target.value as StoreOrderStatus)}
                          className={"h-8 px-2 font-mono text-[10px] uppercase tracking-[0.12em] " + STATUS_STYLE[o.status]}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s} className="bg-white text-[#111110]">{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {NEXT[o.status] ? (
                          <button disabled={busyId === o.id} onClick={() => setStatus(o, NEXT[o.status]!)} className="h-8 border border-[#111110] px-3 font-mono text-[9px] uppercase tracking-[0.16em] hover:bg-[#111110] hover:text-[#F8F6F1]">
                            → {NEXT[o.status]}
                          </button>
                        ) : (
                          <span className="font-mono text-[10px] text-[#111110]/35">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {visibleOrders.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-10 text-center text-[#111110]/50">{loading ? "Loading…" : "No orders match."}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-4 space-y-3 md:hidden">
              {visibleOrders.map((o) => (
                <div key={o.id} className="border border-[#111110]/15 bg-white/70 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <Link href={"/track?code=" + o.order_code} className="font-mono text-[14px]">{o.order_code}</Link>
                      <div className="font-mono text-[9px] text-[#111110]/45">{fmtDate(o.created_at)}</div>
                    </div>
                    <span className={"px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] " + STATUS_STYLE[o.status]}>{o.status}</span>
                  </div>
                  <div className="mt-2 text-[14px] font-medium">{o.customer_name} <span className="font-mono text-[11px] font-normal text-[#111110]/55">{o.phone}</span></div>
                  <div className="mt-1 text-[12px] text-[#111110]/70">{o.items.map((it) => it.qty + "× " + it.name + (it.edition ? " (" + it.edition + ")" : "")).join(", ")}</div>
                  <div className="mt-1 text-[12px] text-[#111110]/55">{o.delivery_zone} · {o.payment_method}</div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#111110]/10 pt-3">
                    <span className="whitespace-nowrap font-mono text-[13px]">{formatKsh(o.total_ksh)}</span>
                    <div className="flex items-center gap-2">
                      <select value={o.status} disabled={busyId === o.id} onChange={(e) => setStatus(o, e.target.value as StoreOrderStatus)} className="h-9 border border-[#111110]/25 bg-white px-2 font-mono text-[11px]">
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                      {NEXT[o.status] && (
                        <button disabled={busyId === o.id} onClick={() => setStatus(o, NEXT[o.status]!)} className="h-9 bg-[#111110] px-3 font-mono text-[9px] uppercase tracking-[0.14em] text-[#F8F6F1]">
                          → {NEXT[o.status]}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {visibleOrders.length === 0 && <p className="py-10 text-center text-[#111110]/50">{loading ? "Loading…" : "No orders match."}</p>}
            </div>
          </>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {visibleProducts.map((p) => {
              const low = p.stock_qty <= LOW;
              return (
                <div key={p.id} className={"border bg-white/70 p-4 " + (low ? "border-[#B8532A]" : "border-[#111110]/15")}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-[0.1em] text-[#111110]/55">{p.sku}</span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#111110]/45">{p.category}</span>
                  </div>
                  <div className="mt-2 font-serif text-[18px] leading-tight">{p.name}</div>
                  <div className="mt-1 font-mono text-[12px]">{formatKsh(p.price_ksh)}</div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#111110]/10 pt-3">
                    <div>
                      <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#111110]/50">Stock</div>
                      <div className={"font-serif text-[26px] leading-none " + (low ? "text-[#B8532A]" : "")}>{p.stock_qty}</div>
                    </div>
                    <div className="flex items-center border border-[#111110]/25">
                      <button disabled={busyId === p.id || p.stock_qty <= 0} onClick={() => patchProduct(p, { stock_qty: p.stock_qty - 1 })} className="flex h-8 w-8 items-center justify-center disabled:opacity-30" aria-label="Decrease stock"><Minus className="h-3 w-3" /></button>
                      <button disabled={busyId === p.id} onClick={() => patchProduct(p, { stock_qty: p.stock_qty + 1 })} className="flex h-8 w-8 items-center justify-center border-l border-[#111110]/25" aria-label="Increase stock"><Plus className="h-3 w-3" /></button>
                    </div>
                  </div>
                  <button
                    disabled={busyId === p.id}
                    onClick={() => patchProduct(p, { active: !p.active })}
                    className={"mt-3 flex h-9 w-full items-center justify-between px-3 font-mono text-[9px] uppercase tracking-[0.18em] " + (p.active ? "bg-[#111110] text-[#F8F6F1]" : "border border-[#111110]/25 text-[#111110]/60")}
                  >
                    <span>{p.active ? "Listed on store" : "Hidden from store"}</span>
                    <span className={"h-3 w-6 rounded-full p-0.5 " + (p.active ? "bg-[#B8532A]" : "bg-[#111110]/20")}>
                      <span className={"block h-2 w-2 rounded-full bg-white transition " + (p.active ? "translate-x-3" : "")} />
                    </span>
                  </button>
                  {low && <div className="mt-2 font-mono text-[9px] uppercase tracking-[0.16em] text-[#B8532A]">{p.stock_qty === 0 ? "Out of stock" : "Low stock"}</div>}
                </div>
              );
            })}
          </div>
        )}
      </main>
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 bg-[#111110] px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F8F6F1] anim-rise">{toast}</div>
      )}
    </div>
  );
}
