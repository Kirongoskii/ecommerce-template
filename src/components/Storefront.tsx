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
  Sparkles,
  Layers,
  Feather,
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
    <span className="inline-flex items-baseline gap-1">
      <span className={"font-sans text-[17px] font-medium uppercase tracking-[0.28em] " + (dark ? "text-[#F3EFEA]" : "text-[#241A1C]")}>
        KORA
      </span>
      <span className={"text-[11px] " + (dark ? "text-[#D9B6BC]" : "text-[#571722]")}>°</span>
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
      <div className="min-h-screen bg-[#F3EFEA] text-[#241A1C]">
        <Header scrolled={scrolled} />
        <main>
          <Hero />
          <FeatureNotes />
          <FeaturedEditorial />
          <Catalog />
          <CustomEdition />
          <Atelier />
        </main>
        <Footer />
      </div>
      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} lines={lines} setLines={setLines} />
      <AiStylist open={stylistOpen} onClose={() => setStylistOpen(false)} />
      <MobileStickyCta
        hidden={bagOpen || stylistOpen}
        label={count > 0 ? "View bag (" + count + ")" : "Explore collection"}
        targetId="shop"
        onAction={count > 0 ? () => setBagOpen(true) : undefined}
      />
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#571722] px-5 py-2.5 text-[12.5px] font-medium text-[#F3EFEA] shadow-xl md:bottom-6"
        >
          {toast}
        </div>
      )}
    </Ctx.Provider>
  );
}

function Header({ scrolled }: { scrolled: boolean }) {
  const { count, openBag } = useBag();
  return (
    <header
      className={"sticky top-0 z-40 transition-colors " + (scrolled ? "border-b border-[#241A1C]/10 bg-[#F3EFEA]/95 backdrop-blur-md" : "bg-[#F3EFEA]")}
    >
      <div className="mx-auto flex h-[66px] max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Link href="/" className="no-underline">
          <Logo />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-4 text-[11px] font-medium uppercase tracking-[0.18em] text-[#5B4D4F] md:flex"
        >
          <a href="#top" className="text-[#241A1C] no-underline hover:text-[#571722]">Home</a>
          <span aria-hidden="true" className="text-[#241A1C]/25">/</span>
          <a href="#shop" className="no-underline hover:text-[#571722]">Collection</a>
          <span aria-hidden="true" className="text-[#241A1C]/25">/</span>
          <a href="#atelier" className="no-underline hover:text-[#571722]">About</a>
          <span aria-hidden="true" className="text-[#241A1C]/25">/</span>
          <Link href="/track" className="no-underline hover:text-[#571722]">Track</Link>
        </nav>

        <div className="flex items-center gap-4">
          <span className="hidden border-l border-[#241A1C]/15 pl-4 text-[11px] tracking-[0.1em] text-[#6B5D5E] sm:inline">
            WESTGATE · NAIROBI
          </span>
          <button
            type="button"
            onClick={openBag}
            aria-label="Open shopping bag"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#241A1C]/15 text-[#241A1C] transition-colors hover:border-[#571722] hover:text-[#571722]"
          >
            <ShoppingBag className="h-4 w-4" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#571722] px-1 text-[10px] font-semibold text-[#F3EFEA]">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-[#E7DED6]">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 lg:grid-cols-12">
        {/* Left Burgundy Rounded Arch Block (Reference 2 FORMA signature shape) */}
        <div className="relative z-10 bg-[#571722] px-6 py-12 text-[#F5EFEA] sm:px-10 sm:py-16 lg:col-span-6 lg:rounded-br-[280px] lg:py-20 lg:pr-14">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#DFC4C8]">
            Objects & Craft · Nairobi
          </p>
          <h1 className="mt-5 font-sans text-[38px] font-light uppercase leading-[1.06] tracking-[0.06em] text-[#F7F2EC] sm:text-[50px] lg:text-[54px]">
            Objects
            <br />
            That Create
            <br />
            <span className="font-serif italic font-normal tracking-[0.02em] text-[#F7F2EC]">
              Atmosphere
            </span>
          </h1>
          <p className="mt-5 max-w-[360px] text-[14.5px] leading-[1.65] text-[#E6D3D6]">
            Full-grain Kenyan leather, architectural stoneware, and handwoven textiles crafted for a calm, expressive space.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <a
              href="#shop"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F5EFEA] px-6 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#241A1C] no-underline transition-opacity hover:opacity-90"
            >
              <span>Explore Collection</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="#atelier"
              className="text-[11.5px] font-medium uppercase tracking-[0.16em] text-[#E8D6D9] no-underline underline-offset-4 hover:underline"
            >
              About Us
            </a>
          </div>
        </div>

        {/* Right Stone Studio Composition */}
        <div className="relative flex items-center justify-center bg-[#E7DED6] px-6 py-10 sm:px-10 lg:col-span-6 lg:py-14">
          <div className="relative w-full max-w-[460px]">
            <div className="overflow-hidden rounded-t-[200px] rounded-b-[24px] bg-[#DFD4CA] shadow-[0_30px_60px_-24px_rgba(36,26,28,0.22)]">
              <img
                src="/images/product-vase.webp"
                alt="Kora Studio sculptural terracotta vessel on warm stone"
                className="aspect-[4/4.3] w-full object-cover"
              />
            </div>
            <div className="mt-4 flex items-center justify-between text-[11.5px] uppercase tracking-[0.14em] text-[#5B4D4F]">
              <span>Terracotta Vessel No. 04</span>
              <span className="font-semibold text-[#571722]">{formatKsh(5200)}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureNotes() {
  const notes = [
    { icon: Layers, title: "Aesthetics", desc: "Thoughtful proportion in every stitch and glaze" },
    { icon: Feather, title: "Natural Materials", desc: "Full-grain leather, stoneware clay, hand-braided sisal" },
    { icon: Sparkles, title: "For Your Space", desc: "Small-batch pieces made in our Nairobi studios" },
  ];
  return (
    <section className="border-y border-[#241A1C]/10 bg-[#ECE5DE]">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 divide-y divide-[#241A1C]/10 px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">
        {notes.map((n) => {
          const Icon = n.icon;
          return (
            <div key={n.title} className="flex items-start gap-4 py-6 sm:px-6 sm:first:pl-0 sm:last:pr-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#571722]/25 text-[#571722]">
                <Icon className="h-4 w-4" strokeWidth={1.5} />
              </span>
              <div>
                <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#241A1C]">
                  {n.title}
                </h2>
                <p className="mt-1 text-[13px] leading-[1.5] text-[#6B5D5E]">{n.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function FeaturedEditorial() {
  const { add } = useBag();
  const thumbProducts = [PRODUCTS[6], PRODUCTS[1], PRODUCTS[3], PRODUCTS[4], PRODUCTS[5]];
  const pairA = PRODUCTS[2]; // Pour-Over Set
  const pairB = PRODUCTS[7]; // Sisal Market Tote

  return (
    <section className="bg-[#F3EFEA] py-14 sm:py-20">
      <div className="mx-auto max-w-[1200px] space-y-10 px-5 sm:space-y-14 sm:px-8">
        {/* Featured Collection Row (Reference 2: big rounded photo left, COLLECTION heading right) */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="overflow-hidden rounded-[22px] bg-[#E5DDD5] lg:col-span-7">
            <img
              src="/images/product-ceramics.webp"
              alt="Charcoal and terracotta stoneware pour-over set"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
          <div className="lg:col-span-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#7D6C6E]">
              Collection
            </p>
            <h2 className="mt-3 font-sans text-[30px] font-light uppercase leading-[1.1] tracking-[0.06em] text-[#241A1C] sm:text-[36px]">
              Stoneware &amp;{" "}
              <span className="font-serif italic normal-case tracking-normal text-[#571722]">
                Leather
              </span>
            </h2>
            <p className="mt-3.5 text-[14px] leading-[1.65] text-[#6B5D5E]">
              Minimal forms, raw kiln textures, and vegetable-tanned hides built to age gracefully in daily Nairobi life.
            </p>
            <a
              href="#shop"
              className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#241A1C]/30 px-6 text-[11.5px] font-medium uppercase tracking-[0.16em] text-[#241A1C] no-underline transition-colors hover:border-[#571722] hover:bg-[#571722] hover:text-[#F3EFEA]"
            >
              <span>View All</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Five-Square Image Strip (Reference 2) */}
        <div className="grid grid-cols-5 gap-2.5 sm:gap-4">
          {thumbProducts.map((p) => (
            <a
              key={p.id}
              href="#shop"
              className="group block overflow-hidden rounded-[14px] bg-[#E6DED6] sm:rounded-[18px]"
            >
              <img
                src={p.image}
                alt={p.name}
                className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </a>
          ))}
        </div>

        {/* Full-Width Burgundy "NEW COLLECTION" Banner (Reference 2) */}
        <div className="grid grid-cols-1 overflow-hidden rounded-[24px] bg-[#571722] text-[#F5EFEA] md:grid-cols-12">
          <div className="md:col-span-4">
            <img
              src="/images/hero-lookbook.webp"
              alt="Rift Weekender cognac leather bag"
              className="h-[200px] w-full object-cover md:h-full"
            />
          </div>
          <div className="flex flex-col justify-between gap-6 p-7 sm:p-10 md:col-span-8 md:flex-row md:items-center">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#DFC4C8]">
                New Collection
              </p>
              <h2 className="mt-2 font-sans text-[28px] font-light uppercase tracking-[0.06em] text-[#F7F2EC] sm:text-[36px]">
                Atelier Essentials
              </h2>
              <p className="mt-2 text-[14px] text-[#E6D3D6]">
                Signature weekender bags, desk valets, and small-batch stoneware ready for same-day Nairobi delivery.
              </p>
            </div>
            <a
              href="#shop"
              aria-label="Browse Atelier Essentials"
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#F5EFEA]/45 text-[#F5EFEA] no-underline transition-colors hover:bg-[#F5EFEA] hover:text-[#571722]"
            >
              <ArrowRight className="h-5 w-5" />
            </a>
          </div>
        </div>

        {/* Paired Editorial Product Tiles (Reference 2 bottom section) */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {[pairA, pairB].map((item, idx) => (
            <article
              key={item.id}
              className="grid grid-cols-12 items-center gap-5 rounded-[22px] bg-[#ECE5DE] p-5 sm:p-6"
            >
              <div className="relative col-span-6">
                {idx === 1 && (
                  <div
                    aria-hidden="true"
                    className="absolute -inset-2 rounded-t-[100px] bg-[#571722]"
                  />
                )}
                <div className="relative overflow-hidden rounded-[16px] bg-[#E3DAD1]">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="aspect-square w-full object-cover"
                  />
                </div>
              </div>
              <div className="col-span-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#571722]">
                  {item.shortName}
                </p>
                <p className="mt-2 text-[13px] leading-[1.55] text-[#5B4D4F]">
                  {item.blurb}
                </p>
                <p className="mt-3 text-[14px] font-semibold text-[#241A1C]">
                  {formatKsh(item.priceKsh)}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    add({
                      sku: item.sku,
                      name: item.name,
                      priceKsh: item.priceKsh,
                      edition: item.editions[0]?.name,
                      image: item.image,
                    })
                  }
                  className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#241A1C]/30 px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#241A1C] transition-colors hover:border-[#571722] hover:bg-[#571722] hover:text-[#F3EFEA]"
                >
                  <span>Shop</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Catalog() {
  const [cat, setCat] = useState<string>("All");
  const [selectedEditions, setSelectedEditions] = useState<Record<string, string>>({});
  const { add } = useBag();

  const items = useMemo(
    () => (cat === "All" ? PRODUCTS : PRODUCTS.filter((p) => p.category === cat)),
    [cat]
  );

  return (
    <section id="shop" className="border-t border-[#241A1C]/10 bg-[#F3EFEA] py-14 sm:py-20">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#7D6C6E]">
              Complete Catalogue
            </p>
            <h2 className="mt-2 font-sans text-[28px] font-light uppercase tracking-[0.05em] text-[#241A1C] sm:text-[36px]">
              All{" "}
              <span className="font-serif italic normal-case tracking-normal text-[#571722]">
                Objects
              </span>
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {["All", ...CATEGORIES].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={"rounded-full px-4 py-2 text-[11.5px] font-medium uppercase tracking-[0.14em] transition-colors " + (cat === c ? "bg-[#571722] text-[#F3EFEA]" : "border border-[#241A1C]/20 text-[#5B4D4F] hover:border-[#571722] hover:text-[#571722]")}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((p) => {
            const activeEdition = selectedEditions[p.id] ?? p.editions[0]?.name ?? "";
            return (
              <article
                key={p.id}
                className="flex flex-col overflow-hidden rounded-[20px] bg-[#ECE5DE] transition-shadow hover:shadow-[0_18px_40px_-20px_rgba(36,26,28,0.2)]"
              >
                <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#E3DAD1]">
                  <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                  {p.badge && (
                    <span className="absolute left-3 top-3 rounded-full bg-[#571722] px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#F3EFEA]">
                      {p.badge}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#7D6C6E]">{p.category}</p>
                  <h3 className="mt-1.5 text-[15px] font-medium leading-[1.3] text-[#241A1C]">
                    {p.shortName}
                  </h3>
                  <p className="mt-1.5 text-[14px] font-semibold text-[#571722]">
                    {formatKsh(p.priceKsh)}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    {p.editions.map((ed) => (
                      <button
                        key={ed.name}
                        type="button"
                        title={ed.name}
                        aria-label={ed.name}
                        onClick={() => setSelectedEditions((prev) => ({ ...prev, [p.id]: ed.name }))}
                        className={"h-5 w-5 rounded-full border transition-transform " + (activeEdition === ed.name ? "scale-110 border-[#571722] ring-2 ring-[#571722]/30" : "border-[#241A1C]/20")}
                        style={{ backgroundColor: ed.hex }}
                      />
                    ))}
                    <span className="ml-1 text-[11px] text-[#6B5D5E]">{activeEdition}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      add({
                        sku: p.sku,
                        name: p.name,
                        priceKsh: p.priceKsh,
                        edition: activeEdition,
                        image: p.image,
                      })
                    }
                    className="mt-5 inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#241A1C]/25 bg-[#F3EFEA] text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#241A1C] transition-colors hover:border-[#571722] hover:bg-[#571722] hover:text-[#F3EFEA]"
                  >
                    Add to Bag
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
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
    <section id="atelier" className="border-t border-[#241A1C]/10 bg-[#ECE5DE] py-14 sm:py-20">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-8 px-5 sm:px-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#571722]">
            About The Brand
          </p>
          <p className="mt-3 text-[14px] leading-[1.7] text-[#5B4D4F]">
            We create interior and travel objects in Nairobi that combine quiet proportion, tactile natural materials, and local kiln &amp; leather craft.
          </p>
          <Link
            href="/track"
            className="mt-5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#241A1C] no-underline hover:text-[#571722]"
          >
            <span>Track an Order</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="md:col-span-4">
          <div className="overflow-hidden rounded-[20px] bg-[#E3DAD1]">
            <img
              src="/images/product-desk.webp"
              alt="Walnut and saddle leather desk tray"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
        <div className="md:col-span-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#571722]">
            Stay In Touch
          </p>
          <p className="mt-3 text-[14px] leading-[1.7] text-[#5B4D4F]">
            Westgate &amp; Lavington Atelier, Nairobi. Same-day Nairobi rider delivery; free on orders over {formatKsh(FREE_NAIROBI_THRESHOLD)}.
          </p>
          <a
            href={"https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Hello Kora Studio, I'd like to enquire about an order.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#241A1C] no-underline hover:text-[#571722]"
          >
            <span>WhatsApp Atelier</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-[#241A1C]/10 bg-[#571722] py-10 text-[#E6D3D6]">
      <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-4 px-5 text-[12px] sm:flex-row sm:items-center sm:px-8">
        <Logo dark />
        <div className="flex flex-wrap items-center gap-5 uppercase tracking-[0.14em] text-[11px]">
          <Link href="/track" className="text-[#F3EFEA]/80 no-underline hover:text-white">Track Order</Link>
          <Link href="/admin" className="text-[#F3EFEA]/80 no-underline hover:text-white">Atelier Admin</Link>
          <span>Nairobi · M-Pesa &amp; Courier</span>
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
