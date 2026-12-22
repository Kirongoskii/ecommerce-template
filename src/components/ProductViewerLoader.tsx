"use client";

import dynamic from "next/dynamic";

const ProductViewer3D = dynamic(() => import("./ProductViewer3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#F8F6F1]/60 anim-pulse">Loading 3D studio</span>
    </div>
  ),
});

export default function ProductViewerLoader({ colorway }: { colorway: string }) {
  return <ProductViewer3D colorway={colorway} />;
}
