"use client";

import { useRef } from "react";
import { gsap, MOTION_QUERY, SplitText, useGSAP } from "@/lib/gsap";

/** A heading whose words rise into place as it scrolls into view. */
export function KineticHeading({ children, className }: { children: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_QUERY, () => {
      SplitText.create(ref.current, {
        type: "words",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.words, {
            yPercent: 70,
            rotationX: -50,
            transformPerspective: 600,
            transformOrigin: "50% 100%",
            opacity: 0,
            stagger: 0.12,
            ease: "power2.out",
            scrollTrigger: { trigger: ref.current, start: "top 92%", end: "top 50%", scrub: 0.4 },
          }),
      });
    });
  });

  return (
    <h2 ref={ref} className={className}>
      {children}
    </h2>
  );
}
