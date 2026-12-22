"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, ArrowUp, Plus, Sparkles } from "lucide-react";
import { PRODUCTS, formatKsh } from "@/data/catalog";
import { useBag } from "./Storefront";

interface Msg {
  role: "user" | "stylist";
  text: string;
  recs?: string[];
}

const SUGGESTIONS = ["Gift under KSh 10,000 for him", "How do I care for leather?", "Delivery to Mombasa?", "Show me ceramics"];

export default function AiStylist({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { add } = useBag();
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "stylist",
      text: "Karibu! I'm the Kora Studio stylist. Tell me a budget, who the gift is for, or ask about leather care and delivery across Kenya.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs, busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const send = async (text: string) => {
    const m = text.trim();
    if (!m || busy) return;
    setMsgs((p) => [...p, { role: "user", text: m }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/stylist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: m }) });
      const j = await res.json();
      setMsgs((p) => [...p, { role: "stylist", text: j.reply ?? j.error ?? "Sorry, please try again.", recs: j.recommendations ?? [] }]);
    } catch {
      setMsgs((p) => [...p, { role: "stylist", text: "I couldn't reach the studio just now. Please WhatsApp us on +254 113 196 070." }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85]">
      <div className="absolute inset-0 bg-[#111110]/55 anim-fade" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-[#F8F6F1] shadow-2xl anim-drawer" role="dialog" aria-label="AI Shopping Stylist">
        <div className="flex h-14 items-center justify-between border-b border-[#111110] bg-[#111110] px-5 text-[#F8F6F1]">
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E29A6E]" />
            <span className="font-serif text-[20px]">AI Shopping Stylist</span>
          </span>
          <button onClick={onClose} aria-label="Close stylist" className="flex h-9 w-9 items-center justify-center border border-[#F8F6F1]/25">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
              <div className={m.role === "user" ? "max-w-[85%] bg-[#111110] px-4 py-3 text-[13.5px] text-[#F8F6F1]" : "max-w-[92%]"}>
                {m.role === "stylist" && <div className="mb-1 font-mono text-[9px] uppercase tracking-[0.22em] text-[#B8532A]">Kora Stylist</div>}
                <p className={m.role === "stylist" ? "text-[14px] leading-relaxed" : ""}>{m.text}</p>
                {m.recs && m.recs.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {m.recs.map((sku) => {
                      const p = PRODUCTS.find((x) => x.sku === sku);
                      if (!p) return null;
                      return (
                        <div key={sku} className="flex items-center gap-3 border border-[#111110]/15 bg-white p-2">
                          <img src={p.image} alt="" className="h-14 w-12 object-cover" />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-serif text-[15px]">{p.name}</div>
                            <div className="font-mono text-[11px]">{formatKsh(p.priceKsh)}</div>
                          </div>
                          <button
                            onClick={() => add({ sku: p.sku, name: p.name, priceKsh: p.priceKsh, edition: p.editions[0].name, image: p.image })}
                            className="flex h-8 items-center gap-1 bg-[#111110] px-2.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#F8F6F1] hover:bg-[#B8532A]"
                          >
                            <Plus className="h-3 w-3" /> Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#111110]/50 anim-pulse">Stylist is curating…</div>}
          <div ref={endRef} />
        </div>
        <div className="border-t border-[#111110]/12 px-5 py-3">
          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => send(s)} className="h-8 shrink-0 border border-[#111110]/20 px-2.5 font-mono text-[9px] uppercase tracking-[0.12em] hover:border-[#111110]">
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2"
          >
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask the stylist…" className="h-11 flex-1 border border-[#111110]/25 bg-white px-3 outline-none focus:border-[#111110]" />
            <button className="flex h-11 w-11 items-center justify-center bg-[#B8532A] text-white" aria-label="Send">
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
