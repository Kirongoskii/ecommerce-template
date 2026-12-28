"use client";

import { useEffect, useState } from "react";

export function MobileStickyCta({
  hidden = false,
  label = "Shop the collection →",
  targetId = "shop",
  onAction,
}: {
  hidden?: boolean;
  label?: string;
  targetId?: string;
  onAction?: () => void;
}) {
  const [targetVisible, setTargetVisible] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolledPastHero(window.scrollY > 260);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const targetEl = document.getElementById(targetId);
    const footerEl = document.querySelector("footer");
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === targetEl) setTargetVisible(entry.isIntersecting);
          if (entry.target === footerEl) setFooterVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.08 }
    );
    if (targetEl) obs.observe(targetEl);
    if (footerEl) obs.observe(footerEl);

    return () => {
      window.removeEventListener("scroll", onScroll);
      obs.disconnect();
    };
  }, [targetId]);

  if (hidden || !scrolledPastHero || targetVisible || footerVisible) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden border-[#111110]/15 bg-[#F8F6F1]/95"
      role="region"
      aria-label="Quick action"
    >
      <button
        type="button"
        onClick={() => {
          if (onAction) {
            onAction();
            return;
          }
          document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
        }}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 text-[15px] font-semibold transition-transform active:scale-[0.98] cursor-pointer bg-[#111110] text-[#F8F6F1] hover:bg-[#B8532A]"
      >
        {label}
      </button>
    </div>
  );
}
