import type { Metadata } from "next";
import { Playfair_Display, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kora Studio Nairobi — Handcrafted Leather, Ceramics & Woven Objects",
  description:
    "Contemporary Kenyan craft. Full-grain leather bags, architectural stoneware, handwoven throws and walnut desk objects from our Westgate & Lavington Atelier, Nairobi. Order with M-Pesa and track delivery across Kenya.",
  openGraph: {
    title: "Kora Studio Nairobi",
    description: "Handcrafted Kenyan leather, ceramics and woven objects. Nairobi delivery and M-Pesa checkout.",
    type: "website",
    locale: "en_KE",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={playfair.variable + " " + inter.variable + " " + jetbrains.variable}>
      <body className="min-h-screen bg-[#F8F6F1] text-[#111110] antialiased selection:bg-[#B8532A]/20">{children}</body>
    </html>
  );
}
