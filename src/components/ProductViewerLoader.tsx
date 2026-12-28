"use client";

import dynamic from "next/dynamic";

const ProductViewer3D = dynamic(() => import("./ProductViewer3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <span className="font-mono text-[13px] text-[#F8F6F1]/60 anim-pulse font-medium">Loading 3D studio</span>
    </div>
  ),
});

export default function ProductViewerLoader({ colorway }: { colorway: string }) {
  return <ProductViewer3D colorway={colorway} />;
}
