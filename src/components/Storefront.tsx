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
import { MobileStickyCta } from "./MobileStickyCta";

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
      <span className={"whitespace-nowrap text-[12px] sm:text-[13px] " + (dark ? "text-[#F8F6F1]/60" : "text-[#111110]/55")}>Studio Nairobi</span>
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
        <MaterialSelector />
        <Catalog />
        <CustomEdition />
        <Atelier />
      </main>
      <Footer />
      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} lines={lines} setLines={setLines} />
      <AiStylist open={stylistOpen} onClose={() => setStylistOpen(false)} />
      <MobileStickyCta
        hidden={bagOpen || stylistOpen}
        label={lines.reduce((n, l) => n + l.qty, 0) > 0 ? `View bag (${lines.reduce((n, l) => n + l.qty, 0)})` : "Shop the collection"}
        targetId="shop"
        onAction={lines.reduce((n, l) => n + l.qty, 0) > 0 ? () => setBagOpen(true) : undefined}
      />
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 anim-rise">
          <div className="flex items-center gap-2 bg-[#111110] px-4 py-3 text-[#F8F6F1] shadow-xl">
            <Check className="h-3.5 w-3.5 text-[#E29A6E]" />
            <span className="font-mono text-[13px] font-medium ">{toast}</span>
            <button onClick={() => setBagOpen(true)} className="ml-2 border-b border-[#E29A6E] font-mono text-[13px] text-[#E29A6E] font-medium">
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
            ["Custom pieces", "/#custom"],
            ["Our studio", "/#atelier"],
            ["Track order", "/track"],
          ].map(([l, h]) => (
            <a key={l} href={h} className="text-[14px] font-medium text-[#111110]/75 transition hover:text-[#B8532A]">
              {l}
            </a>
          ))}
          <button onClick={openStylist} className="text-[14px] font-medium text-[#B8532A] transition hover:text-[#111110]">
            Ask us
          </button>
        </nav>
        <div className="flex items-center gap-2">
          <button
            onClick={openBag}
            className="flex h-9 items-center gap-2 bg-[#111110] px-3 text-[#F8F6F1] transition hover:bg-[#B8532A]"
            aria-label={"Open shopping bag, " + count + " items"}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden font-mono text-[13px] sm:inline font-medium">Bag</span>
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
            ["Custom pieces", "/#custom"],
            ["Our studio", "/#atelier"],
            ["Track order", "/track"],
          ].map(([l, h]) => (
            <a key={l} href={h} onClick={() => setMenu(false)} className="flex items-center justify-between border-b border-[#111110]/10 py-3 font-serif text-xl">
              {l} <ArrowUpRight className="h-4 w-4" />
            </a>
          ))}
          <button onClick={() => { setMenu(false); openStylist(); }} className="flex w-full items-center justify-between py-3 text-left font-serif text-xl text-[#B8532A]">
            Ask us a question <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section className="relative flex min-h-[96svh] items-end overflow-hidden border-b border-[#111110]/12 bg-[#111110] pt-16 text-[#FAF7F2]">
      <div className="absolute inset-0">
        <img
          src="/images/hero-lookbook.webp"
          alt="Cognac full-grain leather weekender bag on a travertine plinth at Kora Studio Nairobi"
          className="h-full w-full object-cover object-[68%_45%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D0C0B]/92 via-[#0D0C0B]/40 to-[#0D0C0B]/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D0C0B]/78 via-[#0D0C0B]/28 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pb-12 pt-28 md:px-10 md:pb-16">
        <div className="max-w-4xl">
          <p className="text-[13.5px] font-medium tracking-[0.02em] text-[#E69B76]">
            Westgate &amp; Lavington Workshop · Nairobi
          </p>
          <h1 className="mt-4 font-serif text-[clamp(46px,7.6vw,104px)] leading-[0.92] tracking-[-0.032em] text-[#FAF7F2] drop-shadow-[0_8px_32px_rgba(0,0,0,0.55)]">
            Small-batch Kenyan leather, stoneware and textiles.
          </h1>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <a
              href="#shop"
              className="group inline-flex h-14 items-center gap-3 bg-[#FAF7F2] px-9 text-[15px] font-semibold text-[#0D0C0B] transition hover:bg-[#D46A3E] hover:text-[#FAF7F2]"
            >
              Shop the collection <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </a>
            <p className="text-[14.5px] text-[#FAF7F2]/75">
              Cut, thrown &amp; woven in Nairobi · M-Pesa checkout nationwide
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function MaterialSelector() {
  const [active, setActive] = useState(0);
  const materials = [
    {
      word: "LEATHER",
      cat: "Leather",
      desc: "Full-grain vegetable-tanned Rift Valley hides, hand-burnished and stitched in our Lavington workshop to patina over decades.",
      meta: "Lifetime seam repair · Numbered batches",
    },
    {
      word: "STONEWARE",
      cat: "Ceramics",
      desc: "Wheel-thrown in small runs using Kenyan volcanic clays and matte ash glazes. Built for everyday tables.",
      meta: "Kiln-fired in Nairobi · Dishwasher safe",
    },
    {
      word: "TEXTILES",
      cat: "Textiles",
      desc: "Heavyweight hand-loomed cotton throws and table linens dyed in warm savannah ochres and deep indigo.",
      meta: "100% East African cotton · Small-batch weaves",
    },
  ];
  const current = materials[active] ?? materials[0];

  return (
    <section className="border-b border-white/10 bg-[#111110] py-20 text-[#FAF7F2] md:py-28">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <p className="mb-6 font-mono text-[13px] text-[#E69B76]">Made by hand in three disciplines</p>
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-1 lg:col-span-7" role="tablist" aria-label="Workshop materials">
            {materials.map((m, idx) => {
              const isSel = idx === active;
              return (
                <button
                  key={m.word}
                  type="button"
                  role="tab"
                  aria-selected={isSel}
                  onClick={() => setActive(idx)}
                  className={
                    "cursor-pointer text-left font-serif text-[clamp(48px,8vw,108px)] leading-[0.92] tracking-[-0.03em] transition-colors " +
                    (isSel ? "text-[#D46A3E]" : "text-[#FAF7F2]/20 hover:text-[#FAF7F2]/60")
                  }
                >
                  {m.word}
                </button>
              );
            })}
          </div>
          <div className="border-t border-white/15 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0">
            <p className="text-[19px] leading-relaxed text-[#FAF7F2]/88">{current.desc}</p>
            <p className="mt-4 font-mono text-[13px] text-[#E69B76]">{current.meta}</p>
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent("kora-filter", { detail: current.cat }));
                document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="mt-7 inline-flex h-12 cursor-pointer items-center gap-2.5 bg-[#FAF7F2] px-7 text-[14px] font-semibold text-[#111110] transition hover:bg-[#D46A3E] hover:text-[#FAF7F2]"
            >
              Explore {current.word.toLowerCase()} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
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
            <h2 className="font-serif text-[44px] leading-[0.95] tracking-[-0.02em] md:text-[76px]">
              The collection
            </h2>
          </div>
          <p className="max-w-[360px] text-[14px] leading-relaxed text-[#111110]/65">
            Every piece is cut, stitched, thrown or woven by hand in Nairobi. Stock is updated as pieces sell.
          </p>
        </Reveal>
        <div className="sticky top-14 z-30 -mx-4 flex flex-col gap-3 border-b border-[#111110]/12 bg-[#F8F6F1]/95 px-4 py-3 backdrop-blur md:top-16 md:mx-0 md:flex-row md:items-center md:justify-between md:px-0">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {["All", ...CATEGORIES].map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={
                  "h-9 shrink-0 border px-3.5 font-mono text-[13px] transition font-medium " +
                  (cat === c ? "border-[#111110] bg-[#111110] text-[#F8F6F1]" : "border-[#111110]/20 hover:border-[#111110]")
                }
              >
                {c}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 font-mono text-[13px] text-[#111110]/60 font-medium">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 border border-[#111110]/20 bg-transparent px-2 font-mono text-[13px] text-[#111110] font-medium">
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
        {soldOut ? (
          <span className="absolute bottom-2 left-2 bg-[#111110] px-2 py-1 font-mono text-[13px] md:bottom-auto md:left-auto md:right-2.5 md:top-2.5 md:text-[13px] text-[#F8F6F1] font-medium">Sold out</span>
        ) : low ? (
          <span className="absolute bottom-2 left-2 bg-[#B8532A] px-2 py-1 font-mono text-[13px] text-white md:bottom-auto md:left-auto md:right-2.5 md:top-2.5 md:text-[13px] font-medium">Only {stock!.qty} left</span>
        ) : null}
        <button
          disabled={soldOut}
          onClick={() => onAdd(edition)}
          className="absolute inset-x-0 bottom-0 hidden h-11 translate-y-full items-center justify-center gap-2 bg-[#111110] font-mono text-[13px] text-[#F8F6F1] transition duration-500 hover:bg-[#B8532A] group-hover:translate-y-0 disabled:bg-[#111110]/60 md:flex font-medium"
        >
          <Plus className="h-3.5 w-3.5" /> {soldOut ? "Sold out" : "Add to bag"}
        </button>
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-serif text-[16px] leading-[1.15] md:text-[19px]">{p.name}</h3>
          <span className="shrink-0 font-mono text-[11px] md:text-[12px]">{formatKsh(p.priceKsh)}</span>
        </div>
        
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
          
        </div>
        <button
          disabled={soldOut}
          onClick={() => onAdd(edition)}
          className="mt-3 flex h-10 items-center justify-center gap-1.5 border border-[#111110] font-mono text-[13px] transition hover:bg-[#111110] hover:text-[#F8F6F1] disabled:opacity-40 md:hidden font-medium"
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
            <h2 className="font-serif text-[42px] leading-[0.95] tracking-[-0.02em] md:text-[64px]">
              Rift Valet &amp;
              <br />
              Travel Case
            </h2>
            <p className="mt-5 max-w-[420px] text-[14px] leading-relaxed text-[#F8F6F1]/65">
              Choose a leather finish and we will hand-cut your piece to order at our Lavington studio.
            </p>
          </Reveal>
          <Reveal delay={120} className="mt-8">
            <div className="font-mono text-[13px] text-[#F8F6F1]/55 font-medium">Leather finish</div>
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
                  <span className="font-mono text-[13px] font-medium ">{c.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-6 flex items-end justify-between border-t border-[#F8F6F1]/14 pt-5">
              <div>
                <div className="font-mono text-[13px] text-[#F8F6F1]/50 font-medium">{current.name}</div>
                <div className="font-serif text-[30px] leading-none">{formatKsh(CUSTOM_EDITION.priceKsh)}</div>
              </div>
              <div className="font-mono text-[13px] text-[#F8F6F1]/50 font-medium">Made to order · 5 days</div>
            </div>
            <button
              onClick={() => {
                add({ sku: CUSTOM_EDITION.sku, name: CUSTOM_EDITION.name, priceKsh: CUSTOM_EDITION.priceKsh, edition: current.name, image: "/images/product-desk.webp" });
              }}
              className="mt-5 flex h-13 w-full items-center justify-center gap-3 bg-[#B8532A] py-4 font-mono text-[13px] text-white transition hover:bg-[#F8F6F1] hover:text-[#111110] font-medium"
            >
              <ShoppingBag className="h-4 w-4" /> Add to bag
            </button>
            <button onClick={openBag} className="mt-3 w-full text-center font-mono text-[13px] text-[#F8F6F1]/60 underline-offset-4 hover:underline font-medium">
              View bag &amp; checkout
            </button>
          </Reveal>
        </div>
        <div className="relative h-[400px] md:h-[560px] lg:h-auto lg:min-h-[680px]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(184,83,42,0.16),transparent_60%)]" />
          <div className="absolute left-4 top-4 z-10 font-mono text-[13px] text-[#F8F6F1]/50 md:left-6 md:top-6 font-medium">Drag to rotate</div>
          <div className="absolute right-4 top-4 z-10 flex items-center gap-2 md:right-6 md:top-6">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: current.hex, boxShadow: "0 0 0 1px rgba(248,246,241,.4)" }} />
            <span className="font-mono text-[13px] text-[#F8F6F1]/70 font-medium">{current.name}</span>
          </div>
          <div className="absolute inset-x-0 top-0 bottom-12 md:bottom-0 lg:bottom-10">
            <ProductViewerLoader colorway={cw} />
          </div>
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-between border-t border-[#F8F6F1]/14 pt-3 font-mono text-[13px] text-[#F8F6F1]/45 md:inset-x-6 font-medium">
            <span>Full-grain leather</span>
            <span>Solid brass hardware</span>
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
            <h2 className="max-w-[640px] font-serif text-[36px] leading-[1.02] tracking-[-0.02em] md:text-[56px]">
              Made in small batches by artisans in Westgate &amp; Lavington.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-px bg-[#111110]/12 sm:grid-cols-3">
            {[
              ["01", "Sourced", "Full-grain hides from Kenyan tanneries, clay from the Aberdares foothills, sisal and cotton from local growers."],
              ["02", "Crafted", "Saddle-stitched by hand, wheel-thrown and kiln-fired, woven on traditional looms. Each piece is signed and numbered."],
              ["03", "Delivered", "Same-day Nairobi rider, G4S courier to Mombasa, Kisumu and Nakuru, or free pickup at our Lavington atelier."],
            ].map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 100} className="bg-[#F8F6F1] p-5">
                <div className="font-serif text-[24px] leading-none text-[#B8532A]">{t}</div>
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
            <div className="font-mono text-[13px] text-[#F8F6F1]/45 font-medium">Shop</div>
            <ul className="mt-4 space-y-2 text-[14px]">
              <li><a href="/#shop" className="hover:text-[#E29A6E]">Collection</a></li>
              <li><a href="/#custom" className="hover:text-[#E29A6E]">Custom pieces</a></li>
              <li><Link href="/track" className="hover:text-[#E29A6E]">Track an order</Link></li>
              {bag && (
                <li>
                  <button onClick={bag.openStylist} className="flex items-center gap-1.5 text-[#E29A6E] hover:text-[#F8F6F1]">
                    Ask us a question
                  </button>
                </li>
              )}
            </ul>
          </div>
          <div>
            <div className="font-mono text-[13px] text-[#F8F6F1]/45 font-medium">Contact</div>
            <ul className="mt-4 space-y-2 font-mono text-[12px]">
              <li><a href={"https://wa.me/" + WHATSAPP} target="_blank" rel="noreferrer" className="hover:text-[#E29A6E]">WhatsApp +254 113 196 070</a></li>
              <li><a href="mailto:orders@korastudio.co.ke" className="hover:text-[#E29A6E]">orders@korastudio.co.ke</a></li>
              <li className="text-[#F8F6F1]/55">Mon–Sat · 9:00–18:00 EAT</li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-2 py-5 font-mono text-[13px] text-[#F8F6F1]/45 sm:flex-row sm:justify-between font-medium">
          <span>© 2026 Kora Studio Nairobi</span>
          <span>Website by Origin Technologies</span>
          <Link href="/admin" className="hover:text-[#F8F6F1]">Staff login</Link>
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
  const [checkoutStep, setCheckoutStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; total: number; zone: string } | null>(null);
  const checkoutStep1Ref = useRef<HTMLDivElement>(null);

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

  const validateCheckoutStep1 = (): boolean => {
    const container = checkoutStep1Ref.current;
    if (!container) return true;
    const controls = Array.from(
      container.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")
    );
    for (const el of controls) {
      if (!el.checkValidity()) {
        el.reportValidity();
        el.focus();
        return false;
      }
    }
    return true;
  };

  const advanceCheckoutStep = () => {
    if (validateCheckoutStep1()) setCheckoutStep(2);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkoutStep === 1) {
      advanceCheckoutStep();
      return;
    }
    if (!validateCheckoutStep1()) {
      setCheckoutStep(1);
      setTimeout(() => validateCheckoutStep1(), 0);
      return;
    }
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
          <button onClick={() => { onClose(); if (done) { setDone(null); setCheckoutStep(1); } }} aria-label="Close bag" className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#111110]/20 transition-transform active:scale-[0.96]">
            <X className="h-4 w-4" />
          </button>
        </div>
        {done ? (
          <div className="flex flex-1 flex-col items-start justify-center px-6 anim-rise">
            <div className="inline-flex items-center gap-2 bg-[#B8532A]/12 px-3 py-1.5 font-mono text-[12px] font-semibold text-[#B8532A]">
              <Package className="h-4 w-4" />
              Order confirmed
            </div>
            <p className="mt-5 font-mono text-[13px] text-[#111110]/55 font-medium">Tracking code</p>
            <p className="font-mono text-[44px] leading-none tracking-tight">{done.code}</p>
            <p className="mt-4 text-[14px] leading-relaxed text-[#111110]/70">
              Asante! Your order of <span className="font-mono font-medium text-[#111110]">{formatKsh(done.total)}</span> ({done.zone}) is in.
            </p>
            <div className="mt-5 w-full border border-[#111110]/12 bg-white p-4 text-[13px] leading-relaxed text-[#111110]/75">
              <p className="font-semibold text-[#111110]">What happens next</p>
              <ul className="mt-1.5 space-y-1">
                <li>1. Our Nairobi atelier will confirm your order on WhatsApp shortly.</li>
                <li>2. Use tracking code <strong className="font-mono text-[#111110]">{done.code}</strong> any time to check dispatch status.</li>
              </ul>
            </div>
            <Link href={"/track?code=" + done.code} className="mt-6 inline-flex h-12 items-center gap-2 bg-[#111110] px-6 font-mono text-[13px] font-medium text-[#F8F6F1] transition-all hover:bg-[#B8532A] active:scale-[0.98]">
              Track this order <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <form
            onSubmit={submit}
            onKeyDown={(e) => {
              if (e.key === "Enter" && checkoutStep === 1 && (e.target as HTMLElement).tagName !== "TEXTAREA" && (e.target as HTMLElement).tagName !== "BUTTON") {
                e.preventDefault();
                advanceCheckoutStep();
              }
            }}
            onInvalidCapture={(e) => {
              if (checkoutStep === 2 && checkoutStep1Ref.current?.contains(e.target as Node)) {
                e.preventDefault();
                const target = e.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
                setCheckoutStep(1);
                setTimeout(() => { target.reportValidity(); target.focus(); }, 0);
              }
            }}
            className="flex flex-1 flex-col overflow-y-auto"
          >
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
                    {l.edition && <span className="mt-0.5 text-[12px] text-[#111110]/55">{l.edition}</span>}
                    <div className="mt-auto flex items-center gap-3 pt-2">
                      <div className="flex items-center border border-[#111110]/25">
                        <button type="button" onClick={() => setQty(l.key, -1)} className="flex h-7 w-7 items-center justify-center" aria-label="Decrease quantity"><Minus className="h-3 w-3" /></button>
                        <span className="w-6 text-center font-mono text-[12px]">{l.qty}</span>
                        <button type="button" onClick={() => setQty(l.key, 1)} className="flex h-7 w-7 items-center justify-center" aria-label="Increase quantity"><Plus className="h-3 w-3" /></button>
                      </div>
                      <button type="button" onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))} className="font-mono text-[13px] text-[#111110]/50 hover:text-[#B8532A] font-medium">Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {lines.length > 0 && (
              <div className="space-y-5 px-5 py-5">
                <div>
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#111110]/65">
                    <span>Step {checkoutStep} of 2 · {checkoutStep === 1 ? "Delivery & details" : "Payment & confirm"}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden bg-[#111110]/10" role="progressbar" aria-valuenow={checkoutStep} aria-valuemin={1} aria-valuemax={2} aria-valuetext={`Step ${checkoutStep} of 2`}>
                    <div className="h-full bg-[#B8532A] transition-all duration-300" style={{ width: checkoutStep === 1 ? "35%" : "80%" }} />
                  </div>
                </div>
                <div ref={checkoutStep1Ref} className={checkoutStep === 1 ? "space-y-5" : "hidden"}>
                <div>
                  <div className="font-mono text-[13px] text-[#111110]/55 font-medium">Delivery</div>
                  <div className="mt-2 space-y-1.5">
                    {DELIVERY_ZONES.map((z) => {
                      const f = deliveryFee(z.id, subtotal);
                      return (
                        <label key={z.id} className={"flex cursor-pointer items-center justify-between border px-3 py-2.5 " + (zone === z.id ? "border-[#111110] bg-white" : "border-[#111110]/15")}>
                          <span className="flex items-center gap-2.5">
                            <input type="radio" name="zone" checked={zone === z.id} onChange={() => setZone(z.id)} className="accent-[#B8532A]" />
                            <span>
                              <span className="block text-[13px]">{z.label}</span>
                              <span className="block font-mono text-[13px] text-[#111110]/50 font-medium">{z.eta}</span>
                            </span>
                          </span>
                          <span className="font-mono text-[11px]">{f === 0 ? "Free" : formatKsh(f)}</span>
                        </label>
                      );
                    })}
                  </div>
                  {zone === "nairobi" && subtotal < FREE_NAIROBI_THRESHOLD && (
                    <p className="mt-1.5 font-mono text-[13px] text-[#B8532A] font-medium">Add {formatKsh(FREE_NAIROBI_THRESHOLD - subtotal)} for free Nairobi delivery</p>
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
                <button type="button" onClick={advanceCheckoutStep} data-step-next className="flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#111110] py-3.5 text-[14px] font-semibold text-[#F8F6F1] transition-all hover:bg-[#B8532A] active:scale-[0.98] cursor-pointer">
                  Continue to payment <ArrowRight className="h-4 w-4" />
                </button>
                </div>
                <div className={checkoutStep === 2 ? "space-y-5" : "hidden"}>
                <div>
                  <div className="font-mono text-[13px] text-[#111110]/55 font-medium">Payment</div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {PAYMENT_METHODS.map((m) => (
                      <button type="button" key={m} onClick={() => setPay(m)} className={"min-h-11 border px-2 py-1.5 font-mono text-[13px] leading-tight font-medium " + (pay === m ? "border-[#111110] bg-[#111110] text-[#F8F6F1]" : "border-[#111110]/20")}>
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
                <div className="flex items-center gap-2.5">
                  <button type="button" onClick={() => setCheckoutStep(1)} className="min-h-[48px] border border-[#111110]/25 px-4 text-[13.5px] font-medium text-[#111110] hover:border-[#111110] cursor-pointer">
                    ← Back
                  </button>
                  <button disabled={submitting} className="flex min-h-[48px] flex-1 items-center justify-center gap-2 bg-[#B8532A] py-3.5 font-mono text-[13.5px] text-white transition-all hover:bg-[#111110] active:scale-[0.98] disabled:opacity-60 font-medium cursor-pointer">
                    {submitting ? "Placing order…" : "Place order · " + formatKsh(total)}
                  </button>
                </div>
                </div>
              </div>
            )}
          </form>
        )}
      </aside>
    </div>
  );
}
