"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Check,
  Package,
} from "lucide-react";
import {
  PRODUCTS,
  CATEGORIES,
  CUSTOM_EDITION,
  DELIVERY_ZONES,
  PAYMENT_METHODS,
  FREE_NAIROBI_THRESHOLD,
  deliveryFee,
  formatKsh,
  type Product,
} from "@/data/catalog";
import ProductViewerLoader from "./ProductViewerLoader";
import { COLORWAYS } from "./ProductViewer3D";
import AiStylist from "./AiStylist";

export interface BagLine {
  key: string;
  sku: string;
  name: string;
  priceKsh: number;
  qty: number;
  edition?: string;
  image: string;
}

interface BagCtx {
  lines: BagLine[];
  count: number;
  add: (line: Omit<BagLine, "key" | "qty">, qty?: number) => void;
  openBag: () => void;
  openStylist: () => void;
}

const Ctx = createContext<BagCtx | null>(null);
export const useBag = () => useContext(Ctx)!;

const WHATSAPP = "254113196070";

function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={"reveal " + className} style={{ transitionDelay: delay + "ms" }}>
      {children}
    </div>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-baseline gap-1.5 sm:gap-2">
      <span className={"font-serif text-[22px] leading-none tracking-[-0.01em] " + (dark ? "text-[#F8F6F1]" : "text-[#111110]")}>Kora</span>
      <span className={"whitespace-nowrap font-mono text-[8px] uppercase tracking-[0.22em] sm:text-[9px] sm:tracking-[0.32em] " + (dark ? "text-[#F8F6F1]/60" : "text-[#111110]/55")}>Studio · Nairobi</span>
    </span>
  );
}

export default function Storefront() {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [stylistOpen, setStylistOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("kora-bag");
      if (raw) setLines(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    setHydrated(true);
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("kora-bag", JSON.stringify(lines));
  }, [lines, hydrated]);

  const add = useCallback((line: Omit<BagLine, "key" | "qty">, qty = 1) => {
    const key = line.sku + "|" + (line.edition ?? "");
    setLines((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) return prev.map((l) => (l.key === key ? { ...l, qty: Math.min(20, l.qty + qty) } : l));
      return [...prev, { ...line, key, qty }];
    });
    setToast(line.name + (line.edition ? " · " + line.edition : "") + " added to bag");
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const count = lines.reduce((s, l) => s + l.qty, 0);
  const ctx = useMemo<BagCtx>(
    () => ({ lines, count, add, openBag: () => setBagOpen(true), openStylist: () => setStylistOpen(true) }),
    [lines, count, add]
  );

  return (
    <Ctx.Provider value={ctx}>
      <Header scrolled={scrolled} />
      <main>
        <Hero />
        <Marquee />
        <Catalog />
        <CustomEdition />
        <Atelier />
      </main>
      <Footer />
      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} lines={lines} setLines={setLines} />
      <AiStylist open={stylistOpen} onClose={() => setStylistOpen(false)} />
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 anim-rise">
          <div className="flex items-center gap-2 bg-[#111110] px-4 py-3 text-[#F8F6F1] shadow-xl">
            <Check className="h-3.5 w-3.5 text-[#E29A6E]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.14em]">{toast}</span>
            <button onClick={() => setBagOpen(true)} className="ml-2 border-b border-[#E29A6E] font-mono text-[11px] uppercase tracking-[0.14em] text-[#E29A6E]">
              View bag
            </button>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

function Header({ scrolled }: { scrolled: boolean }) {
  const { count, openBag, openStylist } = useBag();
  const [menu, setMenu] = useState(false);
  const solid = scrolled || menu;
  return (
    <header
      className={
        "fixed inset-x-0 top-0 z-50 transition-colors duration-500 " +
        (solid ? "bg-[#F8F6F1]/95 backdrop-blur-md border-b border-[#111110]/12" : "bg-transparent border-b border-transparent")
      }
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 md:h-16 md:px-8">
        <Link href="/" aria-label="Kora Studio Nairobi home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          {[
            ["Shop", "/#shop"],
            ["Custom Edition", "/#custom"],
            ["Atelier", "/#atelier"],
            ["Track Order", "/track"],
          ].map(([l, h]) => (
            <a key={l} href={h} className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#111110]/75 transition hover:text-[#B8532A]">
              {l}
            </a>
          ))}
          <button onClick={openStylist} className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#B8532A] transition hover:text-[#111110]">
            <Sparkles className="h-3 w-3" /> AI Stylist
          </button>
        </nav>
        <div className="flex items-center gap-2">
          <button
            onClick={openStylist}
            className="flex h-9 items-center gap-1.5 border border-[#111110]/20 px-2.5 font-mono text-[10px] uppercase tracking-[0.18em] md:hidden"
            aria-label="Open AI Shopping Stylist"
          >
            <Sparkles className="h-3 w-3 text-[#B8532A]" /> Stylist
          </button>
          <button
            onClick={openBag}
            className="flex h-9 items-center gap-2 bg-[#111110] px-3 text-[#F8F6F1] transition hover:bg-[#B8532A]"
            aria-label={"Open shopping bag, " + count + " items"}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] sm:inline">Bag</span>
            <span className="min-w-[18px] bg-[#B8532A] px-1 text-center font-mono text-[10px] leading-[18px] text-white">{count}</span>
          </button>
          <button onClick={() => setMenu((m) => !m)} className="flex h-9 w-9 items-center justify-center border border-[#111110]/20 md:hidden" aria-label="Menu">
            {menu ? <X className="h-4 w-4" /> : <span className="flex flex-col gap-[5px]"><span className="block h-px w-4 bg-[#111110]" /><span className="block h-px w-4 bg-[#111110]" /></span>}
          </button>
        </div>
      </div>
      {menu && (
        <div className="border-t border-[#111110]/10 bg-[#F8F6F1] px-4 pb-4 md:hidden anim-fade">
          {[
            ["Shop the collection", "/#shop"],
            ["Custom Edition 3D", "/#custom"],
            ["The Atelier", "/#atelier"],
            ["Track Order", "/track"],
          ].map(([l, h]) => (
            <a key={l} href={h} onClick={() => setMenu(false)} className="flex items-center justify-between border-b border-[#111110]/10 py-3 font-serif text-xl">
              {l} <ArrowUpRight className="h-4 w-4" />
            </a>
          ))}
        </div>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section className="relative flex min-h-[100svh] flex-col border-b border-[#111110]/12 pt-14 md:pt-16 lg:h-[100svh]">
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 lg:grid-cols-[1.02fr_0.98fr]">
        <div className="order-2 flex flex-col justify-between px-4 pb-4 pt-4 md:px-8 lg:order-1 lg:border-r lg:border-[#111110]/12 lg:py-7">
          <div className="flex items-center justify-between anim-rise">
            <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#111110]/60">FW26 · Lookbook 03</span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.28em] text-[#111110]/60 sm:inline">Handcrafted in Nairobi</span>
          </div>
          <div className="py-3 lg:py-2">
            <h1 className="font-serif text-[clamp(40px,11.5vw,60px)] leading-[0.92] tracking-[-0.025em] lg:text-[clamp(52px,6.6vw,96px)]">
              <span className="block anim-rise" style={{ animationDelay: "80ms" }}>Objects made</span>
              <span className="block anim-rise italic text-[#B8532A]" style={{ animationDelay: "200ms" }}>slowly,</span>
              <span className="block anim-rise" style={{ animationDelay: "320ms" }}>by hand.</span>
            </h1>
            <p className="mt-4 max-w-[440px] text-[14px] leading-relaxed text-[#111110]/70 anim-rise md:text-[15px]" style={{ animationDelay: "460ms" }}>
              Full-grain Kenyan leather, wheel-thrown stoneware and handwoven textiles from our Westgate &amp; Lavington atelier. Small batches, numbered pieces, delivered across Kenya.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 anim-rise md:gap-3" style={{ animationDelay: "560ms" }}>
              <a href="#shop" className="group inline-flex h-11 items-center gap-3 bg-[#111110] px-5 md:h-12 md:px-6 font-mono text-[11px] uppercase tracking-[0.2em] text-[#F8F6F1] transition hover:bg-[#B8532A]">
                Shop the collection <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
              </a>
              <a href="#custom" className="inline-flex h-11 items-center gap-2 border border-[#111110] px-4 md:h-12 md:px-5 font-mono text-[11px] uppercase tracking-[0.2em] transition hover:bg-[#111110] hover:text-[#F8F6F1]">
                Design in 3D
              </a>
            </div>
          </div>
          <div className="anim-rise" style={{ animationDelay: "680ms" }}>
            <div className="h-px w-full origin-left bg-[#111110]/15 anim-line" />
            <div className="grid grid-cols-4">
              {CATEGORIES.map((c, i) => (
                <a
                  key={c}
                  href={"#shop"}
                  onClick={() => window.dispatchEvent(new CustomEvent("kora-filter", { detail: c }))}
                  className={"group flex flex-col gap-1 py-3 " + (i > 0 ? "border-l border-[#111110]/12 pl-3" : "")}
                >
                  <span className="font-mono text-[9px] tracking-[0.2em] text-[#B8532A]">0{i + 1}</span>
                  <span className="text-[11px] font-medium leading-tight transition group-hover:text-[#B8532A] md:text-[12.5px]">{c}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="relative order-1 h-[36svh] min-h-[240px] overflow-hidden bg-[#E9E2D6] lg:order-2 lg:h-auto">
          <div className="absolute inset-0 anim-clip">
            <img src="/images/hero-lookbook.webp" alt="Cognac full-grain leather weekender bag on a travertine plinth" className="h-full w-full object-cover anim-kenburns" />
          </div>
          <div className="absolute left-4 top-4 bg-[#F8F6F1] px-3 py-2 anim-rise md:left-6 md:top-6" style={{ animationDelay: "700ms" }}>
            <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#111110]/60">KRS-LTH-001</div>
            <div className="font-serif text-[15px] leading-tight">Rift Weekender</div>
            <div className="font-mono text-[11px]">{formatKsh(24500)}</div>
          </div>
          <div className="absolute bottom-0 right-0 flex items-center gap-3 bg-[#111110] px-4 py-3 text-[#F8F6F1] anim-rise md:px-6" style={{ animationDelay: "820ms" }}>
            <span className="h-2 w-2 bg-[#B8532A]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em]">Saddle Cognac · Edition 12 of 40</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  const items = ["Full-grain Kenyan leather", "M-Pesa checkout", "Nairobi same-day rider", "Handwoven textiles", "Free Lavington pickup", "Wheel-thrown stoneware", "Numbered editions"];
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden border-b border-[#111110]/12 bg-[#B8532A] py-3 text-[#F8F6F1]">
      <div className="flex w-max anim-marquee">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0">
            {row.map((t, i) => (
              <span key={k + "-" + i} className="flex items-center gap-6 px-6 font-mono text-[11px] uppercase tracking-[0.26em]">
                {t} <span className="h-1.5 w-1.5 rotate-45 bg-[#F8F6F1]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

type Sort = "featured" | "asc" | "desc";

function Catalog() {
  const { add } = useBag();
  const [cat, setCat] = useState<string>("All");
  const [sort, setSort] = useState<Sort>("featured");
  const [editions, setEditions] = useState<Record<string, string>>({});
  const [stock, setStock] = useState<Record<string, { qty: number; active: boolean }>>({});

  useEffect(() => {
    const onFilter = (e: Event) => setCat((e as CustomEvent<string>).detail);
    window.addEventListener("kora-filter", onFilter);
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j?.products) return;
        const m: Record<string, { qty: number; active: boolean }> = {};
        for (const p of j.products) m[p.sku] = { qty: p.stock_qty, active: p.active };
        setStock(m);
      })
      .catch(() => undefined);
    return () => window.removeEventListener("kora-filter", onFilter);
  }, []);

  const list = useMemo(() => {
    let l = PRODUCTS.filter((p) => cat === "All" || p.category === cat);
    if (sort === "asc") l = [...l].sort((a, b) => a.priceKsh - b.priceKsh);
    if (sort === "desc") l = [...l].sort((a, b) => b.priceKsh - a.priceKsh);
    if (sort === "featured") l = [...l].sort((a, b) => a.featured - b.featured);
    return l;
  }, [cat, sort]);

  return (
    <section id="shop" className="scroll-mt-16 border-b border-[#111110]/12">
      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        <Reveal className="grid gap-6 border-b border-[#111110]/12 py-12 md:grid-cols-[1fr_auto] md:items-end md:py-16">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#B8532A]">The Collection · {String(PRODUCTS.length).padStart(2, "0")} pieces</span>
            <h2 className="mt-3 font-serif text-[44px] leading-[0.95] tracking-[-0.02em] md:text-[76px]">
              Shop <span className="italic">Kora</span>
            </h2>
          </div>
          <p className="max-w-[360px] text-[14px] leading-relaxed text-[#111110]/65">
            Every piece is cut, stitched, thrown or woven by hand in Nairobi. Live stock updates from the atelier floor.
          </p>
        </Reveal>
        <div className="sticky top-14 z-30 -mx-4 flex flex-col gap-3 border-b border-[#111110]/12 bg-[#F8F6F1]/95 px-4 py-3 backdrop-blur md:top-16 md:mx-0 md:flex-row md:items-center md:justify-between md:px-0">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {["All", ...CATEGORIES].map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={
                  "h-9 shrink-0 border px-3.5 font-mono text-[10px] uppercase tracking-[0.18em] transition " +
                  (cat === c ? "border-[#111110] bg-[#111110] text-[#F8F6F1]" : "border-[#111110]/20 hover:border-[#111110]")
                }
              >
                {c}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#111110]/60">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 border border-[#111110]/20 bg-transparent px-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#111110]">
              <option value="featured">Featured</option>
              <option value="asc">Price: Low–High</option>
              <option value="desc">Price: High–Low</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 py-8 md:gap-x-6 lg:grid-cols-4 lg:py-12">
          {list.map((p, i) => (
            <ProductCard
              key={p.id}
              p={p}
              index={i}
              edition={editions[p.id] ?? p.editions[0].name}
              onEdition={(e) => setEditions((s) => ({ ...s, [p.id]: e }))}
              stock={stock[p.sku]}
              onAdd={(edition) => add({ sku: p.sku, name: p.name, priceKsh: p.priceKsh, edition, image: p.image })}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductCard({
  p,
  index,
  edition,
  onEdition,
  stock,
  onAdd,
}: {
  p: Product;
  index: number;
  edition: string;
  onEdition: (e: string) => void;
  stock?: { qty: number; active: boolean };
  onAdd: (edition: string) => void;
}) {
  const soldOut = stock ? stock.qty <= 0 || !stock.active : false;
  const low = stock && stock.qty > 0 && stock.qty <= 4;
  return (
    <Reveal delay={(index % 4) * 90} className="group flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-[#ECE7DD]">
        <img src={p.image} alt={p.name} className={"product-img h-full w-full object-cover " + (soldOut ? "grayscale" : "")} loading="lazy" />
        <span className="absolute left-2 top-2 bg-[#F8F6F1]/95 px-1.5 py-1 font-mono text-[8px] uppercase tracking-[0.12em] md:left-2.5 md:top-2.5 md:px-2 md:text-[9px] md:tracking-[0.18em]">{p.sku}</span>
        {soldOut ? (
          <span className="absolute bottom-2 left-2 bg-[#111110] px-2 py-1 font-mono text-[8px] md:bottom-auto md:left-auto md:right-2.5 md:top-2.5 md:text-[9px] uppercase tracking-[0.18em] text-[#F8F6F1]">Sold out</span>
        ) : low ? (
          <span className="absolute bottom-2 left-2 bg-[#B8532A] px-2 py-1 font-mono text-[8px] uppercase tracking-[0.18em] text-white md:bottom-auto md:left-auto md:right-2.5 md:top-2.5 md:text-[9px]">Only {stock!.qty} left</span>
        ) : p.badge && p.badge !== "Low stock" ? (
          <span className="absolute bottom-2 left-2 bg-[#B8532A] px-2 py-1 font-mono text-[8px] uppercase tracking-[0.18em] text-white md:bottom-auto md:left-auto md:right-2.5 md:top-2.5 md:text-[9px]">{p.badge}</span>
        ) : null}
        <button
          disabled={soldOut}
          onClick={() => onAdd(edition)}
          className="absolute inset-x-0 bottom-0 hidden h-11 translate-y-full items-center justify-center gap-2 bg-[#111110] font-mono text-[10px] uppercase tracking-[0.2em] text-[#F8F6F1] transition duration-500 hover:bg-[#B8532A] group-hover:translate-y-0 disabled:bg-[#111110]/60 md:flex"
        >
          <Plus className="h-3.5 w-3.5" /> {soldOut ? "Sold out" : "Add to bag"}
        </button>
      </div>
      <div className="flex flex-1 flex-col border-t border-[#111110] pt-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-serif text-[16px] leading-[1.15] md:text-[19px]">{p.name}</h3>
          <span className="shrink-0 font-mono text-[11px] md:text-[12px]">{formatKsh(p.priceKsh)}</span>
        </div>
        <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#111110]/50">{p.category}</p>
        <p className="mt-2 hidden text-[12.5px] leading-relaxed text-[#111110]/65 md:block">{p.blurb}</p>
        <div className="mt-3 flex items-center gap-1.5">
          {p.editions.map((e) => (
            <button
              key={e.name}
              onClick={() => onEdition(e.name)}
              title={e.name}
              aria-label={"Select " + e.name}
              className={"h-4 w-4 rounded-full border transition " + (edition === e.name ? "ring-1 ring-[#111110] ring-offset-2 ring-offset-[#F8F6F1]" : "border-[#111110]/20")}
              style={{ background: e.hex }}
            />
          ))}
          <span className="ml-1 truncate font-mono text-[9px] uppercase tracking-[0.14em] text-[#111110]/55">{edition}</span>
        </div>
        <button
          disabled={soldOut}
          onClick={() => onAdd(edition)}
          className="mt-3 flex h-10 items-center justify-center gap-1.5 border border-[#111110] font-mono text-[10px] uppercase tracking-[0.18em] transition hover:bg-[#111110] hover:text-[#F8F6F1] disabled:opacity-40 md:hidden"
        >
          <Plus className="h-3 w-3" /> {soldOut ? "Sold out" : "Add"}
        </button>
      </div>
    </Reveal>
  );
}

function CustomEdition() {
  const { add, openBag } = useBag();
  const [cw, setCw] = useState(COLORWAYS[0].id);
  const current = COLORWAYS.find((c) => c.id === cw)!;
  return (
    <section id="custom" className="scroll-mt-16 bg-[#111110] text-[#F8F6F1]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="flex flex-col justify-between border-b border-[#F8F6F1]/14 px-4 py-12 md:px-8 lg:border-b-0 lg:border-r lg:py-16">
          <Reveal>
            <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#E29A6E]">Custom Edition · 3D Studio</span>
            <h2 className="mt-4 font-serif text-[42px] leading-[0.95] tracking-[-0.02em] md:text-[64px]">
              Rift Valet <span className="italic">&amp;</span>
              <br />
              Travel Case
            </h2>
            <p className="mt-5 max-w-[420px] text-[14px] leading-relaxed text-[#F8F6F1]/65">
              Drag to orbit the piece under studio light. Choose a leather finish and we hand-cut your edition to order at the Lavington atelier.
            </p>
          </Reveal>
          <Reveal delay={120} className="mt-8">
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F8F6F1]/55">Leather finish</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {COLORWAYS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCw(c.id)}
                  className={
                    "flex h-12 items-center gap-3 border px-3 text-left transition " +
                    (cw === c.id ? "border-[#F8F6F1] bg-[#F8F6F1]/8" : "border-[#F8F6F1]/18 hover:border-[#F8F6F1]/50")
                  }
                  aria-pressed={cw === c.id}
                >
                  <span className="h-5 w-5 rounded-full border border-white/25" style={{ background: c.hex }} />
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em]">{c.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-6 flex items-end justify-between border-t border-[#F8F6F1]/14 pt-5">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#F8F6F1]/50">{CUSTOM_EDITION.sku} · {current.name}</div>
                <div className="font-serif text-[30px] leading-none">{formatKsh(CUSTOM_EDITION.priceKsh)}</div>
              </div>
              <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#F8F6F1]/50">Made to order · 5 days</div>
            </div>
            <button
              onClick={() => {
                add({ sku: CUSTOM_EDITION.sku, name: CUSTOM_EDITION.name, priceKsh: CUSTOM_EDITION.priceKsh, edition: current.name, image: "/images/product-desk.webp" });
              }}
              className="mt-5 flex h-13 w-full items-center justify-center gap-3 bg-[#B8532A] py-4 font-mono text-[11px] uppercase tracking-[0.2em] text-white transition hover:bg-[#F8F6F1] hover:text-[#111110]"
            >
              <ShoppingBag className="h-4 w-4" /> Add Custom Edition to Bag ({formatKsh(CUSTOM_EDITION.priceKsh)})
            </button>
            <button onClick={openBag} className="mt-3 w-full text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[#F8F6F1]/60 underline-offset-4 hover:underline">
              View bag &amp; checkout
            </button>
          </Reveal>
        </div>
        <div className="relative h-[400px] md:h-[560px] lg:h-auto lg:min-h-[680px]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(184,83,42,0.16),transparent_60%)]" />
          <div className="absolute left-4 top-4 z-10 font-mono text-[9px] uppercase tracking-[0.24em] text-[#F8F6F1]/50 md:left-6 md:top-6">Drag to rotate · 360°</div>
          <div className="absolute right-4 top-4 z-10 flex items-center gap-2 md:right-6 md:top-6">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: current.hex, boxShadow: "0 0 0 1px rgba(248,246,241,.4)" }} />
            <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#F8F6F1]/70">{current.name}</span>
          </div>
          <div className="absolute inset-x-0 top-0 bottom-12 md:bottom-0 lg:bottom-10">
            <ProductViewerLoader colorway={cw} />
          </div>
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-between border-t border-[#F8F6F1]/14 pt-3 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F8F6F1]/45 md:inset-x-6">
            <span>Full-grain leather</span>
            <span>Solid brass hardware</span>
            <span>Travertine plinth</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Atelier() {
  return (
    <section id="atelier" className="scroll-mt-16 border-b border-[#111110]/12">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12">
        <Reveal className="relative min-h-[320px] overflow-hidden lg:col-span-5">
          <img src="/images/product-vase.webp" alt="Terracotta vessel on a gallery plinth" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        </Reveal>
        <div className="px-4 py-12 md:px-10 lg:col-span-7 lg:py-20">
          <Reveal>
            <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#B8532A]">The Atelier</span>
            <h2 className="mt-4 max-w-[640px] font-serif text-[36px] leading-[1.02] tracking-[-0.02em] md:text-[56px]">
              Made in small batches by artisans in <span className="italic">Westgate &amp; Lavington</span>.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-px bg-[#111110]/12 sm:grid-cols-3">
            {[
              ["01", "Sourced", "Full-grain hides from Kenyan tanneries, clay from the Aberdares foothills, sisal and cotton from local growers."],
              ["02", "Crafted", "Saddle-stitched by hand, wheel-thrown and kiln-fired, woven on traditional looms. Each piece is signed and numbered."],
              ["03", "Delivered", "Same-day Nairobi rider, G4S courier to Mombasa, Kisumu and Nakuru, or free pickup at our Lavington atelier."],
            ].map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 100} className="bg-[#F8F6F1] p-5">
                <div className="font-serif text-[40px] italic leading-none text-[#B8532A]">{n}</div>
                <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em]">{t}</div>
                <p className="mt-2 text-[13px] leading-relaxed text-[#111110]/65">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const bag = useContext(Ctx);
  return (
    <footer className="bg-[#111110] text-[#F8F6F1]">
      <div className="mx-auto max-w-[1440px] px-4 pt-14 md:px-8">
        <div className="grid gap-10 border-b border-[#F8F6F1]/14 pb-12 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="font-serif text-[64px] leading-[0.85] tracking-[-0.03em] md:text-[120px]">Kora</div>
            <p className="mt-4 max-w-[360px] text-[13.5px] leading-relaxed text-[#F8F6F1]/60">
              Contemporary Kenyan craft. Westgate &amp; Lavington Atelier, Nairobi.
            </p>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F8F6F1]/45">Shop</div>
            <ul className="mt-4 space-y-2 text-[14px]">
              <li><a href="/#shop" className="hover:text-[#E29A6E]">Collection</a></li>
              <li><a href="/#custom" className="hover:text-[#E29A6E]">Custom Edition 3D</a></li>
              <li><Link href="/track" className="hover:text-[#E29A6E]">Track an order</Link></li>
              {bag && (
                <li>
                  <button onClick={bag.openStylist} className="flex items-center gap-1.5 text-[#E29A6E] hover:text-[#F8F6F1]">
                    <Sparkles className="h-3.5 w-3.5" /> AI Shopping Stylist
                  </button>
                </li>
              )}
            </ul>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F8F6F1]/45">Contact</div>
            <ul className="mt-4 space-y-2 font-mono text-[12px]">
              <li><a href={"https://wa.me/" + WHATSAPP} target="_blank" rel="noreferrer" className="hover:text-[#E29A6E]">WhatsApp +254 113 196 070</a></li>
              <li><a href="mailto:orders@korastudio.co.ke" className="hover:text-[#E29A6E]">orders@korastudio.co.ke</a></li>
              <li className="text-[#F8F6F1]/55">Mon–Sat · 9:00–18:00 EAT</li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-2 py-5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#F8F6F1]/45 sm:flex-row sm:justify-between">
          <span>© 2026 Kora Studio Nairobi</span>
          <span>Template by Origin Technologies</span>
          <Link href="/admin" className="hover:text-[#F8F6F1]">Orders &amp; Inventory Desk</Link>
        </div>
      </div>
    </footer>
  );
}

function BagDrawer({
  open,
  onClose,
  lines,
  setLines,
}: {
  open: boolean;
  onClose: () => void;
  lines: BagLine[];
  setLines: React.Dispatch<React.SetStateAction<BagLine[]>>;
}) {
  const [zone, setZone] = useState("nairobi");
  const [pay, setPay] = useState(PAYMENT_METHODS[0]);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; total: number; zone: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  const subtotal = lines.reduce((s, l) => s + l.priceKsh * l.qty, 0);
  const fee = lines.length ? deliveryFee(zone, subtotal) : 0;
  const total = subtotal + fee;
  const zoneObj = DELIVERY_ZONES.find((z) => z.id === zone)!;

  const setQty = (key: string, d: number) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, qty: l.qty + d } : l)).filter((l) => l.qty > 0));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: form.name,
          phone: form.phone,
          email: form.email,
          delivery_zone: zone,
          address: form.address,
          payment_method: pay,
          items: lines.map((l) => ({ sku: l.sku, qty: l.qty, edition: l.edition })),
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Checkout failed");
      setDone({ code: j.order.order_code, total: j.order.total_ksh, zone: j.order.delivery_zone });
      setLines([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80]">
      <div className="absolute inset-0 bg-[#111110]/55 anim-fade" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col bg-[#F8F6F1] shadow-2xl anim-drawer" role="dialog" aria-label="Shopping bag">
        <div className="flex h-14 items-center justify-between border-b border-[#111110] px-5">
          <span className="font-serif text-[22px]">{done ? "Order confirmed" : "Your bag"}</span>
          <button onClick={() => { onClose(); if (done) setDone(null); }} aria-label="Close bag" className="flex h-9 w-9 items-center justify-center border border-[#111110]/20">
            <X className="h-4 w-4" />
          </button>
        </div>
        {done ? (
          <div className="flex flex-1 flex-col items-start justify-center px-6 anim-rise">
            <Package className="h-8 w-8 text-[#B8532A]" />
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.24em] text-[#111110]/55">Tracking code</p>
            <p className="font-mono text-[44px] leading-none tracking-tight">{done.code}</p>
            <p className="mt-4 text-[14px] leading-relaxed text-[#111110]/70">
              Asante! We&apos;ve received your order of <span className="font-mono">{formatKsh(done.total)}</span> ({done.zone}). Our atelier will confirm on WhatsApp shortly.
            </p>
            <Link href={"/track?code=" + done.code} className="mt-6 inline-flex h-12 items-center gap-2 bg-[#111110] px-6 font-mono text-[11px] uppercase tracking-[0.2em] text-[#F8F6F1]">
              Track this order <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-1 flex-col overflow-y-auto">
            <div className="px-5">
              {lines.length === 0 && (
                <p className="py-10 text-center text-[14px] text-[#111110]/60">Your bag is empty. Explore the collection to add pieces.</p>
              )}
              {lines.map((l) => (
                <div key={l.key} className="flex gap-3 border-b border-[#111110]/12 py-4">
                  <img src={l.image} alt="" className="h-20 w-16 shrink-0 object-cover" />
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <span className="font-serif text-[16px] leading-tight">{l.name}</span>
                      <span className="font-mono text-[12px]">{formatKsh(l.priceKsh * l.qty)}</span>
                    </div>
                    <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#111110]/50">{l.sku}{l.edition ? " · " + l.edition : ""}</span>
                    <div className="mt-auto flex items-center gap-3 pt-2">
                      <div className="flex items-center border border-[#111110]/25">
                        <button type="button" onClick={() => setQty(l.key, -1)} className="flex h-7 w-7 items-center justify-center" aria-label="Decrease quantity"><Minus className="h-3 w-3" /></button>
                        <span className="w-6 text-center font-mono text-[12px]">{l.qty}</span>
                        <button type="button" onClick={() => setQty(l.key, 1)} className="flex h-7 w-7 items-center justify-center" aria-label="Increase quantity"><Plus className="h-3 w-3" /></button>
                      </div>
                      <button type="button" onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))} className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#111110]/50 hover:text-[#B8532A]">Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {lines.length > 0 && (
              <div className="space-y-5 px-5 py-5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#111110]/55">Delivery</div>
                  <div className="mt-2 space-y-1.5">
                    {DELIVERY_ZONES.map((z) => {
                      const f = deliveryFee(z.id, subtotal);
                      return (
                        <label key={z.id} className={"flex cursor-pointer items-center justify-between border px-3 py-2.5 " + (zone === z.id ? "border-[#111110] bg-white" : "border-[#111110]/15")}>
                          <span className="flex items-center gap-2.5">
                            <input type="radio" name="zone" checked={zone === z.id} onChange={() => setZone(z.id)} className="accent-[#B8532A]" />
                            <span>
                              <span className="block text-[13px]">{z.label}</span>
                              <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-[#111110]/50">{z.eta}</span>
                            </span>
                          </span>
                          <span className="font-mono text-[11px]">{f === 0 ? "Free" : formatKsh(f)}</span>
                        </label>
                      );
                    })}
                  </div>
                  {zone === "nairobi" && subtotal < FREE_NAIROBI_THRESHOLD && (
                    <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#B8532A]">Add {formatKsh(FREE_NAIROBI_THRESHOLD - subtotal)} for free Nairobi delivery</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="col-span-2 h-11 border border-[#111110]/20 bg-white px-3 outline-none focus:border-[#111110]" />
                  <input required placeholder="Phone (M-Pesa)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-11 border border-[#111110]/20 bg-white px-3 outline-none focus:border-[#111110]" />
                  <input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-11 border border-[#111110]/20 bg-white px-3 outline-none focus:border-[#111110]" />
                  {zoneObj.id !== "pickup" && (
                    <input required placeholder="Delivery address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="col-span-2 h-11 border border-[#111110]/20 bg-white px-3 outline-none focus:border-[#111110]" />
                  )}
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#111110]/55">Payment</div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {PAYMENT_METHODS.map((m) => (
                      <button type="button" key={m} onClick={() => setPay(m)} className={"min-h-11 border px-2 py-1.5 font-mono text-[9px] uppercase leading-tight tracking-[0.1em] " + (pay === m ? "border-[#111110] bg-[#111110] text-[#F8F6F1]" : "border-[#111110]/20")}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5 border-t border-[#111110] pt-4 font-mono text-[12px]">
                  <div className="flex justify-between"><span className="text-[#111110]/60">Subtotal</span><span>{formatKsh(subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-[#111110]/60">Delivery</span><span>{fee === 0 ? "Free" : formatKsh(fee)}</span></div>
                  <div className="flex justify-between pt-1 font-serif text-[22px]"><span>Total</span><span className="font-mono text-[18px]">{formatKsh(total)}</span></div>
                </div>
                {error && <p className="text-[13px] text-[#B8532A]">{error}</p>}
                <button disabled={submitting} className="flex h-13 w-full items-center justify-center gap-2 bg-[#B8532A] py-4 font-mono text-[11px] uppercase tracking-[0.2em] text-white transition hover:bg-[#111110] disabled:opacity-60">
                  {submitting ? "Placing order…" : "Place order · " + formatKsh(total)}
                </button>
              </div>
            )}
          </form>
        )}
      </aside>
    </div>
  );
}
