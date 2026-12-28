"use client";

import { useRef } from "react";
import { gsap, MOTION_QUERY, useGSAP } from "@/lib/gsap";

/* The route in FlightRoute: five stops at quarters of its width, alternating between these heights. */
const HIGH = 0.3;
const LOW = 0.7;
const LEGS = 4;
const LEG = 0.6; // seconds between two stops

const WIDE = `${MOTION_QUERY} and (min-width: 1024px)`;
const NARROW = `${MOTION_QUERY} and (max-width: 1023.98px)`;
/* Counts what is above the screen as seen, so a jump past the route cannot leave it hidden. */
const PASSED = "100000px";

/**
 * Plays the experience route once, on its own clock. Everything is rendered finished; only what is
 * still below the screen is set back to its start, so reduced motion and no-JS see the whole route.
 */
export function FlightPlan({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      const one = (el: Element, name: string) => el.querySelector<HTMLElement>(`[data-${name}]`);
      const stops = () => gsap.utils.toArray<HTMLElement>("[data-stop]", root.current);

      /** A stop lights up and its card arrives. */
      const arrive = (tl: gsap.core.Timeline, stop: HTMLElement, at: number) => {
        const lit = one(stop, "lit");
        const ping = one(stop, "ping");
        const stem = one(stop, "stem");
        const card = one(stop, "card");
        if (lit) tl.from(lit, { scale: 0, duration: 0.4, ease: "back.out(2.5)" }, at);
        if (ping) tl.fromTo(ping, { scale: 1, opacity: 0.9 }, { scale: 3.2, opacity: 0, duration: 0.8, ease: "power2.out", immediateRender: false }, at);
        if (stem) tl.from(stem, { scaleY: 0, duration: 0.25, ease: "power1.out" }, at);
        if (card) tl.from(card, { y: 28, opacity: 0, duration: 0.7, ease: "power3.out", clearProps: "transform,opacity" }, at + 0.1);
      };

      mm.add(WIDE, () => {
        const route = root.current?.querySelector<HTMLElement>("[data-route]");
        // measured on the whole block: cards already on screen (reload, language switch) must stay
        if (!root.current || !route || root.current.getBoundingClientRect().top < window.innerHeight) return;
        const plane = one(route, "plane")!;
        const nose = one(route, "nose")!;
        const curtain = one(route, "curtain")!;
        const trail = one(route, "trail")!;
        const flight = { p: 0 };

        // Percent transforms only, so the path and the aircraft stay together through a resize
        const render = () => {
          const leg = Math.min(Math.floor(flight.p), LEGS - 1);
          const u = flight.p - leg;
          const from = leg % 2 ? LOW : HIGH;
          const to = leg % 2 ? HIGH : LOW;
          // the same cubic as the drawn path: horizontal tangents at both stops
          const x = (leg + 1.5 * u * (1 - u) + u ** 3) / LEGS;
          const y = from + (to - from) * u * u * (3 - 2 * u);
          const dx = ((1.5 - 3 * u + 3 * u * u) * route.clientWidth) / LEGS;
          const dy = 6 * u * (1 - u) * (to - from) * route.clientHeight;
          gsap.set(plane, { xPercent: (x - 1) * 100, yPercent: (y - HIGH) * 100 });
          gsap.set(nose, { rotation: (Math.atan2(dy, dx) * 180) / Math.PI });
          gsap.set(curtain, { xPercent: (x - 1) * 100 });
          gsap.set(trail, { xPercent: (1 - x) * 100 });
        };
        render();

        const tl = gsap.timeline({ paused: true });
        const list = stops();
        for (let leg = 0; leg < LEGS; leg++) {
          tl.to(flight, { p: leg + 1, duration: LEG, ease: "power1.inOut", onUpdate: render }, 0.2 + leg * LEG);
        }
        list.forEach((stop, i) => arrive(tl, stop, 0.1 + i * LEG));

        const observer = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            tl.play();
          },
          { rootMargin: `${PASSED} 0px -20% 0px` },
        );
        observer.observe(route);
        return () => {
          observer.disconnect();
          gsap.set([plane, nose, curtain, trail], { clearProps: "transform" });
        };
      });

      mm.add(NARROW, () => {
        const timelines = new Map<Element, gsap.core.Timeline>();
        stops()
          .filter((stop) => stop.getBoundingClientRect().top > window.innerHeight)
          .forEach((stop) => {
            const tl = gsap.timeline({ paused: true });
            const segment = one(stop, "segment");
            arrive(tl, stop, 0);
            if (segment) tl.from(segment, { scaleY: 0, duration: 0.7, ease: "power1.inOut" }, 0.15);
            timelines.set(stop, tl);
          });

        const observer = new IntersectionObserver(
          (entries) => {
            entries
              .filter((e) => e.isIntersecting)
              .forEach((e, i) => {
                observer.unobserve(e.target);
                timelines.get(e.target)?.delay(i * 0.15).restart(true);
              });
          },
          { rootMargin: `${PASSED} 0px -8% 0px` },
        );
        timelines.forEach((_, stop) => observer.observe(stop));
        return () => observer.disconnect();
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative">
      {children}
    </div>
  );
}
