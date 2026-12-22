import { NextResponse } from "next/server";
import { PRODUCTS, formatKsh } from "@/data/catalog";
import { getSupabaseServerClient } from "@/lib/supabase";

async function unavailableSkus(): Promise<Set<string>> {
  try {
    const { data } = await getSupabaseServerClient().from("store_products").select("sku, stock_qty, active");
    return new Set((data ?? []).filter((p) => p.stock_qty <= 0 || !p.active).map((p) => p.sku as string));
  } catch {
    return new Set();
  }
}

export const dynamic = "force-dynamic";

interface StylistReply {
  reply: string;
  recommendations: string[];
  source: "gemini" | "studio";
}

function budgetFrom(text: string): number | null {
  const m = text.replace(/,/g, "").match(/(?:ksh|kes|sh)?\s*(\d+(?:\.\d+)?)\s*(k)?/i);
  if (!m) return null;
  let n = parseFloat(m[1]);
  if (m[2]) n *= 1000;
  if (n < 1000 && !m[2]) n *= 1000;
  return n;
}

function structuredFallback(message: string): StylistReply {
  const t = message.toLowerCase();
  const bySku = (skus: string[]) => skus.filter((s) => PRODUCTS.some((p) => p.sku === s));

  if (/deliver|shipping|mombasa|kisumu|nakuru|rider|courier|how long|pickup|collect/.test(t)) {
    return {
      reply:
        "Delivery across Kenya: Nairobi Same-Day Rider is KSh 350 (free on Nairobi orders over KSh 15,000). Mombasa, Kisumu and Nakuru go by G4S courier for KSh 650 and arrive in 1–3 working days. You can also collect free from our Lavington Atelier within 2 hours. Pay by M-Pesa Express / Till, card on delivery or cash on delivery.",
      recommendations: [],
      source: "studio",
    };
  }
  if (/care|clean|condition|maintain|rain|water/.test(t)) {
    return {
      reply:
        "Leather care: wipe with a soft dry cloth, keep away from prolonged sun, and condition every 3–4 months with a neutral leather balm. If caught in Nairobi rain, let it dry naturally away from heat. Stoneware is hand-wash only; throws can be cold gentle-washed or dry cleaned.",
      recommendations: bySku(["KRS-LTH-001", "KRS-LTH-006"]),
      source: "studio",
    };
  }
  const budget = budgetFrom(t);
  if (budget || /gift|present|birthday|wedding|anniversary|him|her|dad|mum|mom/.test(t)) {
    const b = budget ?? 10000;
    let pool = PRODUCTS.filter((p) => p.priceKsh <= b).sort((a, c) => c.priceKsh - a.priceKsh);
    if (/him|dad|husband|brother|men/.test(t)) pool = [...pool.filter((p) => p.category !== "Ceramics"), ...pool.filter((p) => p.category === "Ceramics")];
    if (/home|house|host|kitchen|coffee/.test(t)) pool = [...pool.filter((p) => p.category === "Ceramics" || p.category === "Textiles"), ...pool.filter((p) => p.category !== "Ceramics" && p.category !== "Textiles")];
    const picks = pool.slice(0, 3);
    if (picks.length === 0) {
      const cheapest = [...PRODUCTS].sort((a, c) => a.priceKsh - c.priceKsh)[0];
      return {
        reply: "Our most accessible piece is the " + cheapest.name + " at " + formatKsh(cheapest.priceKsh) + ". I can suggest pairings if you share a slightly higher budget.",
        recommendations: [cheapest.sku],
        source: "studio",
      };
    }
    return {
      reply:
        "For a budget of " + formatKsh(b) + ", these are my studio picks. Each arrives gift-wrapped in ivory tissue with a hand-written card. Tap Add to Bag on any piece below.",
      recommendations: picks.map((p) => p.sku),
      source: "studio",
    };
  }
  if (/ceramic|coffee|pour|vase|tableware/.test(t)) {
    return { reply: "Our ceramics are wheel-thrown stoneware in matte charcoal and raw terracotta. Here are the pieces I'd start with.", recommendations: bySku(["KRS-CER-003", "KRS-CER-007"]), source: "studio" };
  }
  if (/leather|bag|tote|weekender|wallet/.test(t)) {
    return { reply: "All our leather is full-grain Kenyan hide, hand-cut and saddle-stitched. These are the leather pieces clients love most.", recommendations: bySku(["KRS-LTH-001", "KRS-LTH-002", "KRS-LTH-006"]), source: "studio" };
  }
  if (/custom|edition|colou?r|3d|finish/.test(t)) {
    return { reply: "The Rift Valet & Travel Case Custom Edition (KSh 18,500) lets you choose Saddle Cognac, Obsidian Black, Savanna Sand or Burnt Ochre on the 3D turntable, then add it straight to your bag.", recommendations: [], source: "studio" };
  }
  return {
    reply:
      "Karibu to Kora Studio. I can recommend gifts by budget (e.g. “gift under KSh 10,000”), explain leather care, or share delivery timelines across Kenya. What are you looking for?",
    recommendations: bySku(["KRS-LTH-001", "KRS-CER-003"]),
    source: "studio",
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = String(body.message ?? "").slice(0, 800).trim();
    if (!message) return NextResponse.json({ error: "Message required" }, { status: 400 });

    const key = process.env.GEMINI_API_KEY?.trim();
    if (key) {
      try {
        const catalog = PRODUCTS.map((p) => p.sku + " | " + p.name + " | " + p.category + " | " + formatKsh(p.priceKsh)).join("\n");
        const prompt =
          "You are the AI Shopping Stylist for Kora Studio Nairobi, a contemporary Kenyan craft brand (leather bags, ceramics, woven throws, desk objects). Be warm, concise (max 70 words), premium. Catalog:\n" +
          catalog +
          "\nDelivery: Nairobi Same-Day Rider KSh 350 (free over KSh 15,000), Mombasa/Kisumu/Nakuru G4S KSh 650 (1-3 days), Lavington Atelier Pickup free. Payments: M-Pesa, card on delivery, cash on delivery.\nRespond ONLY as JSON: {\"reply\": string, \"recommendations\": string[] of SKUs}.\nCustomer: " +
          message;
        const res = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + key,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.6 } }),
            signal: AbortSignal.timeout(9000),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
          const parsed = JSON.parse(text);
          if (parsed && typeof parsed.reply === "string") {
            const gone = await unavailableSkus();
          const recs = Array.isArray(parsed.recommendations)
              ? parsed.recommendations.map(String).filter((s: string) => PRODUCTS.some((p) => p.sku === s)).slice(0, 3)
              : [];
            return NextResponse.json({ reply: parsed.reply, recommendations: recs.filter((s: string) => !gone.has(s)), source: "gemini" } satisfies StylistReply);
          }
        }
      } catch {
        /* fall through */
      }
    }
    const out = structuredFallback(message);
    const gone = await unavailableSkus();
    out.recommendations = out.recommendations.filter((s) => !gone.has(s));
    return NextResponse.json(out);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Stylist unavailable" }, { status: 500 });
  }
}
