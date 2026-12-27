"use client";

import { useRef } from "react";
import { gsap, MOTION_QUERY, useGSAP } from "@/lib/gsap";

const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;
const SIZE = 13;

/**
 * The detection box, applied to text: four corners lock onto the `[data-lock]`
 * child under the cursor. With `tour`, the box first reads the words one by one
 * and then rests on the last.
 */
export function LockOn({
  as: Tag = "div",
  tour = false,
  pad = 6,
  className = "",
  children,
}: {
  as?: "div" | "span";
  tour?: boolean;
  pad?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement & HTMLSpanElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_QUERY, () => {
        const el = root.current!;
        const box = el.querySelector<HTMLElement>(":scope > .lock-box")!;
        const corners = gsap.utils.toArray<HTMLElement>(box.children);
        const targets = gsap.utils.toArray<HTMLElement>("[data-lock]", el);
        let current: HTMLElement | null = null;
        let step: gsap.core.Tween | undefined;

        const lock = (target: HTMLElement, duration = 0.45) => {
          current?.removeAttribute("data-locked");
          const appearing = !current;
          current = target;
          target.setAttribute("data-locked", "");
          const { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = target;
          corners.forEach((corner, i) => {
            const [cx, cy] = CORNERS[i];
            const x = l - pad + cx * (w + pad * 2 - SIZE);
            const y = t - pad + cy * (h + pad * 2 - SIZE);
            // A fresh lock closes in from outside, like the one on the avatar
            if (appearing && duration) gsap.set(corner, { x: x + (cx * 2 - 1) * 22, y: y + (cy * 2 - 1) * 18 });
            gsap.to(corner, { x, y, duration, ease: "power3.out", overwrite: true });
          });
          gsap.to(box, { opacity: 1, duration: 0.2, overwrite: true });
        };
        const release = () => {
          current?.removeAttribute("data-locked");
          current = null;
          gsap.to(box, { opacity: 0, duration: 0.25, overwrite: true });
        };

        const read = (i: number) => {
          if (i >= targets.length) return;
          lock(targets[i], i === 0 ? 0.5 : 0.4);
          step = gsap.delayedCall(0.42, read, [i + 1]);
        };
        if (tour) step = gsap.delayedCall(1.1, read, [0]);

        const onOver = (e: PointerEvent) => {
          const target = (e.target as Element).closest<HTMLElement>("[data-lock]");
          if (!target || target === current) return;
          step?.kill();
          lock(target);
        };
        const onLeave = () => {
          if (tour) lock(targets[targets.length - 1], 0.6);
          else release();
        };
        el.addEventListener("pointerover", onOver);
        el.addEventListener("pointerleave", onLeave);
        const resize = new ResizeObserver(() => current && lock(current, 0));
        resize.observe(el);
        return () => {
          el.removeEventListener("pointerover", onOver);
          el.removeEventListener("pointerleave", onLeave);
          resize.disconnect();
          current?.removeAttribute("data-locked");
        };
      });
    },
    { scope: root },
  );

  return (
    <Tag ref={root} className={`relative ${className}`}>
      {children}
      <span className="lock-box" aria-hidden="true">
        {CORNERS.map(([x, y]) => (
          <span
            key={`${x}${y}`}
            className={`${x ? "border-r-2" : "border-l-2"} ${y ? "border-b-2" : "border-t-2"}`}
          />
        ))}
      </span>
    </Tag>
  );
}
