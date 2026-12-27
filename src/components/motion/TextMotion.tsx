"use client";

import { gsap, MOTION_QUERY, SplitText, useGSAP } from "@/lib/gsap";

/**
 * Plays every `[data-reveal]` in the page once, the moment it enters the screen.
 * The animation runs on its own clock, never on scroll distance, so text can't
 * get stuck half visible. Kinds:
 *   words  headings: words rise out of a mask
 *   lines  paragraphs: lines rise out of a mask
 *   item   cards and list rows: a short rise and fade
 *   in     nothing here; CSS reacts to `data-in`
 * Elements already on screen at load are left alone, and without JS all is visible.
 */
export function TextMotion() {
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_QUERY, (context) => {
      const waiting = gsap.utils.toArray<HTMLElement>("main [data-reveal]").filter((el) => {
        const below = el.getBoundingClientRect().top > window.innerHeight;
        if (!below) el.dataset.in = "";
        return below;
      });
      const kind = (el: HTMLElement) => el.dataset.reveal;
      gsap.set(waiting.filter((el) => kind(el) !== "in"), { opacity: 0 });

      const play = (el: HTMLElement, delay: number) => {
        el.dataset.in = "";
        const type = kind(el);
        if (type === "item") {
          gsap.fromTo(
            el,
            { y: 34 },
            { y: 0, opacity: 1, duration: 0.8, delay, ease: "power3.out", clearProps: "transform,opacity" },
          );
        } else if (type === "words" || type === "lines") {
          // Split only while animating; the original markup is back right after
          const split = SplitText.create(el, { type, mask: type, [`${type}Class`]: "rv", aria: "none" });
          gsap.set(el, { clearProps: "opacity" });
          gsap.from(split[type], {
            yPercent: 135,
            rotation: type === "words" ? 5 : 0,
            transformOrigin: "0% 100%",
            duration: 0.9,
            delay,
            // long paragraphs on phones must not take longer than short ones
            stagger: { amount: Math.min(0.4, split[type].length * 0.07) },
            ease: "expo.out",
            onComplete: () => split.revert(),
          });
        }
      };

      const observer = new IntersectionObserver(
        (entries) => {
          entries
            .filter((e) => e.isIntersecting)
            .forEach((e, i) => {
              observer.unobserve(e.target);
              context.add(() => play(e.target as HTMLElement, Math.min(i, 6) * 0.07));
            });
        },
        { rootMargin: "0px 0px -3% 0px" },
      );
      waiting.forEach((el) => observer.observe(el));
      return () => observer.disconnect();
    });
  });
  return null;
}
