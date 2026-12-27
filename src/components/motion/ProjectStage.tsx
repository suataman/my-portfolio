"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, SplitText, STAGE_QUERY, useGSAP } from "@/lib/gsap";

/** Each panel rests for HOLD, then the camera moves on to the next for the remainder of the unit. */
const HOLD = 0.4;
const MOVE = 1 - HOLD;

/**
 * Pinned scrollytelling for the featured projects. Pinning itself is CSS
 * (`position: sticky`, see `.stage-track`), so the page height is right from
 * the first paint; GSAP only scrubs the hand-over between panels.
 */
export function ProjectStage({ count, children }: { count: number; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let alive = true;
    document.fonts.ready.then(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useGSAP(
    () => {
      const el = root.current;
      if (!el || !fontsReady) return;

      gsap.matchMedia().add(STAGE_QUERY, () => {
        const panels = gsap.utils.toArray<HTMLElement>("[data-panel]", el);
        const ticks = gsap.utils.toArray<HTMLElement>("[data-tick]", el);
        const parts = panels.map((panel) => ({
          words: SplitText.create(panel.querySelector("[data-title]"), { type: "words" }).words,
          lines: panel.querySelectorAll("[data-line]"),
          visual: panel.querySelector("[data-visual]"),
        }));
        const total = panels.length - 1 + HOLD;
        let active = 0;

        const activate = (index: number) => {
          active = index;
          panels.forEach((p, i) => p.setAttribute("data-active", String(i === index)));
        };

        const tl = gsap.timeline({
          defaults: { ease: "none", immediateRender: false },
          scrollTrigger: { trigger: el, start: "top 64px", end: "bottom bottom", scrub: 0.35 },
          onUpdate: () => {
            const index = Math.min(panels.length - 1, Math.floor(tl.time() + 0.3));
            if (index !== active) activate(index);
          },
        });

        for (let i = 0; i < panels.length - 1; i++) {
          const from = parts[i];
          const to = parts[i + 1];
          const out = i + HOLD;
          const enter = out + MOVE * 0.4;

          // The camera flies through the current visual…
          tl.fromTo(from.visual, { scale: 1, z: 0 }, { scale: 1.3, duration: MOVE * 0.5, ease: "power2.in" }, out)
            .fromTo(from.words, { yPercent: 0 }, { yPercent: -80, duration: MOVE * 0.4, stagger: 0.02, ease: "power2.in" }, out)
            .fromTo(from.lines, { y: 0 }, { y: -36, duration: MOVE * 0.4, stagger: 0.015, ease: "power2.in" }, out)
            .fromTo(panels[i], { opacity: 1 }, { opacity: 0, duration: MOVE * 0.32 }, out + MOVE * 0.08)
            // …and the next one comes up from behind it
            .fromTo(panels[i + 1], { opacity: 0 }, { opacity: 1, duration: MOVE * 0.35 }, enter)
            .fromTo(
              to.visual,
              { scale: 0.68, rotationY: -16, transformPerspective: 1200 },
              { scale: 1, rotationY: 0, duration: MOVE * 0.6, ease: "power2.out" },
              enter,
            )
            .fromTo(to.words, { yPercent: 45 }, { yPercent: 0, duration: MOVE * 0.45, stagger: 0.025, ease: "power2.out" }, enter)
            .fromTo(to.lines, { y: 40 }, { y: 0, duration: MOVE * 0.5, stagger: 0.02, ease: "power2.out" }, enter);
        }
        ticks.forEach((tick, i) => {
          tl.fromTo(tick, { scaleY: 0 }, { scaleY: 1, duration: i === panels.length - 1 ? HOLD : 1 }, i);
        });
        tl.set({}, {}, total);

        // Tabbing into a panel that is off stage brings it on stage
        const onFocus = (e: FocusEvent) => {
          const index = panels.findIndex((p) => p.contains(e.target as Node));
          const st = tl.scrollTrigger;
          if (index < 0 || index === active || !st) return;
          window.scrollTo({ top: st.start + ((index + HOLD / 2) / total) * (st.end - st.start), behavior: "instant" });
        };
        el.addEventListener("focusin", onFocus);
        return () => {
          el.removeEventListener("focusin", onFocus);
          activate(0);
        };
      });
    },
    { scope: root, dependencies: [fontsReady], revertOnUpdate: true },
  );

  return (
    <div ref={root} className="stage-track" style={{ "--panels": count } as React.CSSProperties}>
      <div className="stage-pin space-y-6 stage:space-y-0">
        {children}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-7 hidden flex-col justify-center gap-2 stage:flex">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className="relative h-12 w-0.5 overflow-hidden rounded-full bg-line">
              <span data-tick className="absolute inset-0 origin-top scale-y-0 bg-accent" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
