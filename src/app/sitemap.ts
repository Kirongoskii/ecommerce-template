import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: "https://ecommerce-template-bice-two.vercel.app/", lastModified, changeFrequency: "weekly", priority: 1 },
    { url: "https://ecommerce-template-bice-two.vercel.app/track", lastModified, changeFrequency: "weekly", priority: 0.8 },
  ];
}
