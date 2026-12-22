export type Category = "Leather" | "Ceramics" | "Textiles" | "Desk Objects";

export interface Edition {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  shortName: string;
  category: Category;
  priceKsh: number;
  image: string;
  editions: Edition[];
  blurb: string;
  featured: number;
  badge?: string;
}

export const CATEGORIES: Category[] = ["Leather", "Ceramics", "Textiles", "Desk Objects"];

export const PRODUCTS: Product[] = [
  {
    id: "weekender",
    sku: "KRS-LTH-001",
    name: "Rift Weekender — Cognac",
    shortName: "Rift Weekender",
    category: "Leather",
    priceKsh: 24500,
    image: "/images/hero-lookbook.webp",
    editions: [
      { name: "Saddle Cognac", hex: "#8A4B2A" },
      { name: "Obsidian Black", hex: "#1A1A18" },
      { name: "Savanna Sand", hex: "#C8AE8A" },
    ],
    blurb: "Full-grain Kenyan leather, hand-cut and saddle-stitched with solid brass hardware. Fits a 15\" laptop and two days of travel.",
    featured: 1,
    badge: "Signature",
  },
  {
    id: "tote",
    sku: "KRS-LTH-002",
    name: "Westgate Architectural Tote — Obsidian",
    shortName: "Architectural Tote",
    category: "Leather",
    priceKsh: 18900,
    image: "/images/product-tote.webp",
    editions: [
      { name: "Obsidian Black", hex: "#1A1A18" },
      { name: "Saddle Cognac", hex: "#8A4B2A" },
    ],
    blurb: "Structured pebbled leather with a reinforced base, brushed brass posts and a detachable shoulder strap.",
    featured: 2,
  },
  {
    id: "pourover",
    sku: "KRS-CER-003",
    name: "Charcoal & Terracotta Pour-Over Set",
    shortName: "Pour-Over Set",
    category: "Ceramics",
    priceKsh: 7800,
    image: "/images/product-ceramics.webp",
    editions: [
      { name: "Charcoal", hex: "#3A3A38" },
      { name: "Raw Terracotta", hex: "#B5633F" },
    ],
    blurb: "Wheel-thrown stoneware dripper, glass carafe and two cups, fired in our Karen kiln partners' studio.",
    featured: 3,
  },
  {
    id: "throw",
    sku: "KRS-TEX-004",
    name: "Savanna Geometric Throw",
    shortName: "Savanna Throw",
    category: "Textiles",
    priceKsh: 9500,
    image: "/images/product-throw.webp",
    editions: [
      { name: "Ivory / Sand", hex: "#E6DCC8" },
      { name: "Espresso", hex: "#3B2A22" },
    ],
    blurb: "Handwoven cotton-and-wool throw with a geometric motif drawn from Maasai beadwork proportions.",
    featured: 4,
    badge: "Low stock",
  },
  {
    id: "valet",
    sku: "KRS-DSK-005",
    name: "Walnut & Saddle Leather Desk Valet",
    shortName: "Desk Valet",
    category: "Desk Objects",
    priceKsh: 12500,
    image: "/images/product-desk.webp",
    editions: [
      { name: "Walnut", hex: "#4A2F1F" },
      { name: "Ebonised", hex: "#1E1B19" },
    ],
    blurb: "Solid Kenyan walnut tray lined in saddle leather with a brushed brass pen rest and phone cradle.",
    featured: 5,
  },
  {
    id: "wallet",
    sku: "KRS-LTH-006",
    name: "Atelier Bifold Wallet & Card Sleeve",
    shortName: "Wallet & Card Sleeve",
    category: "Leather",
    priceKsh: 6400,
    image: "/images/product-wallet.webp",
    editions: [
      { name: "Saddle Cognac", hex: "#8A4B2A" },
      { name: "Obsidian Black", hex: "#1A1A18" },
    ],
    blurb: "Vegetable-tanned bifold with six card slots, paired with a slim four-card sleeve. Gift-boxed.",
    featured: 6,
    badge: "Low stock",
  },
  {
    id: "vessel",
    sku: "KRS-CER-007",
    name: "Terracotta Vessel No. 04",
    shortName: "Terracotta Vessel",
    category: "Ceramics",
    priceKsh: 5200,
    image: "/images/product-vase.webp",
    editions: [
      { name: "Raw Terracotta", hex: "#B5633F" },
      { name: "Bone", hex: "#E9E1D2" },
    ],
    blurb: "A sculptural raw-clay vessel with a hand-finished matte surface. Each piece is one of a kind.",
    featured: 7,
  },
  {
    id: "basket",
    sku: "KRS-TEX-008",
    name: "Sisal & Leather Market Tote",
    shortName: "Sisal Market Tote",
    category: "Textiles",
    priceKsh: 8900,
    image: "/images/product-basket.webp",
    editions: [
      { name: "Natural Sisal", hex: "#D9C49A" },
      { name: "Saddle Trim", hex: "#8A4B2A" },
    ],
    blurb: "Hand-braided sisal basket finished with vegetable-tanned leather handles and brass rivets.",
    featured: 8,
  },
];

export const CUSTOM_EDITION = {
  sku: "KRS-CST-000",
  name: "Rift Valet & Travel Case — Custom Edition",
  priceKsh: 18500,
};

export interface DeliveryZone {
  id: string;
  label: string;
  feeKsh: number;
  eta: string;
}

export const DELIVERY_ZONES: DeliveryZone[] = [
  { id: "nairobi", label: "Nairobi Same-Day Rider", feeKsh: 350, eta: "Same day, within Nairobi" },
  { id: "courier", label: "Mombasa/Kisumu/Nakuru G4S Courier", feeKsh: 650, eta: "1–3 working days" },
  { id: "pickup", label: "Lavington Atelier Pickup", feeKsh: 0, eta: "Ready in 2 hours" },
];

export const FREE_NAIROBI_THRESHOLD = 15000;

export const PAYMENT_METHODS = ["M-Pesa Express / Till", "Card on Delivery", "Cash on Delivery"];

export function deliveryFee(zoneId: string, subtotal: number): number {
  const zone = DELIVERY_ZONES.find((z) => z.id === zoneId || z.label === zoneId);
  if (!zone) return 0;
  if (zone.id === "nairobi" && subtotal >= FREE_NAIROBI_THRESHOLD) return 0;
  return zone.feeKsh;
}

export function formatKsh(n: number): string {
  return "KSh " + Math.round(n).toLocaleString("en-KE");
}
