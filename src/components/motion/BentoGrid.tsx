"use client";

import { useRef } from "react";
import { gsap, HOVER_QUERY, useGSAP } from "@/lib/gsap";

/** Bento list: each tile tilts and lights up under the cursor. */
export function BentoGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(HOVER_QUERY, () => {
        const cleanups = gsap.utils.toArray<HTMLElement>("[data-tile]", root.current).map((tile) => {
          const glow = tile.querySelector<HTMLElement>(".tile-glow");
          gsap.set(tile, { transformPerspective: 900 });
          const rx = gsap.quickTo(tile, "rotationX", { duration: 0.45, ease: "power3.out" });
          const ry = gsap.quickTo(tile, "rotationY", { duration: 0.45, ease: "power3.out" });
          const gx = gsap.quickTo(glow, "x", { duration: 0.3, ease: "power3.out" });
          const gy = gsap.quickTo(glow, "y", { duration: 0.3, ease: "power3.out" });

          const onMove = (e: PointerEvent) => {
            const box = tile.getBoundingClientRect();
            const x = e.clientX - box.left;
            const y = e.clientY - box.top;
            gx(x);
            gy(y);
            rx((0.5 - y / box.height) * 5);
            ry((x / box.width - 0.5) * 5);
          };
          const onLeave = () => {
            rx(0);
            ry(0);
          };
          tile.addEventListener("pointermove", onMove, { passive: true });
          tile.addEventListener("pointerleave", onLeave);
          return () => {
            tile.removeEventListener("pointermove", onMove);
            tile.removeEventListener("pointerleave", onLeave);
          };
        });
        return () => cleanups.forEach((off) => off());
      });
    },
    { scope: root },
  );

  return (
    <ul ref={root} className={className}>
      {children}
    </ul>
  );
}
