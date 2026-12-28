"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { afterFirstPaint, canRun3D, SCENE_QUERY } from "@/lib/can-run-3d";
import { STAGE_QUERY } from "@/lib/gsap";
import { stage, timeAt } from "@/lib/stage";
import type { Area } from "../three/ProjectModels";

const ProjectModels = dynamic(() => import("../three/ProjectModels"), { ssr: false });

/** Height of the sticky header, in pixels. */
const HEADER = 64;
/** Space around the model box inside the canvas: towards the text, and above and below. */
const GAP = { x: 24, y: 16 };

/**
 * The featured projects. On desktop the panels are a screen high each and scroll
 * normally (CSS, so the page height is right from the first paint). On capable
 * machines one sticky canvas on the right shows a 3D model for the panel nearest
 * the centre of the screen; everyone else keeps the flat visuals.
 */
export function ProjectStage({ slugs, children }: { slugs: string[]; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const [models, setModels] = useState<"off" | "loading" | "ready">("off");
  const [area, setArea] = useState<Area | null>(null);
  const [live, setLive] = useState(false);
  const onReady = useCallback(() => setModels("ready"), []);
  const onLost = useCallback(() => setModels("off"), []);

  // Which project the models show. Panel positions are cached, so scrolling reads no layout.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let centres: number[] = [];
    let top = 0;
    let bottom = 0;
    let seen = false;

    const follow = () => {
      const { scrollY, innerHeight } = window;
      stage.target = timeAt(centres, scrollY + (innerHeight + HEADER) / 2);
      const onScreen = bottom > scrollY + HEADER && top < scrollY + innerHeight;
      // nothing to animate towards while the scene is not being watched
      if (!onScreen || !seen) stage.time = stage.target;
      seen = onScreen;
    };
    const measure = () => {
      const box = el.getBoundingClientRect();
      top = box.top + window.scrollY;
      bottom = top + box.height;
      centres = Array.from(el.querySelectorAll("[data-panel]"), (panel) => {
        const { top, height } = panel.getBoundingClientRect();
        return top + window.scrollY + height / 2;
      });
      follow();
    };

    // the body too: anything that changes height above the scene moves the panels
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    resize.observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", follow, { passive: true });
    let alive = true;
    document.fonts.ready.then(() => alive && measure());
    return () => {
      alive = false;
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", follow);
    };
  }, []);

  // Loads while the reader is still near the top, so nothing compiles mid-scroll; renders only while visible
  useEffect(() => {
    const el = root.current;
    const box = view.current;
    if (!el || !box) return;

    const measure = () => {
      const { left, width } = el.getBoundingClientRect();
      const canvasH = box.clientHeight;
      if (!canvasH) return;
      setArea({
        x: GAP.x,
        y: GAP.y,
        w: width / 2 - GAP.x,
        h: canvasH - GAP.y * 2,
        // from the middle of the page to the edge of the screen
        canvasW: document.documentElement.clientWidth - left - width / 2,
        canvasH,
      });
    };
    const resize = new ResizeObserver(measure);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = afterFirstPaint(() => {
      if (!window.matchMedia(STAGE_QUERY).matches || !canRun3D()) return;
      // the hero's scene goes first
      timer = setTimeout(() => {
        resize.observe(el);
        resize.observe(box);
        // the canvas reaches the screen edge: a wider window changes it even when neither box resizes
        window.addEventListener("resize", measure);
        setModels("loading");
      }, 900);
    });
    const onScreen = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
    onScreen.observe(el);

    const queries = [STAGE_QUERY, SCENE_QUERY].map((q) => window.matchMedia(q));
    const onChange = () => queries.some((q) => !q.matches) && setModels("off");
    queries.forEach((q) => q.addEventListener("change", onChange));
    return () => {
      cancel();
      clearTimeout(timer);
      onScreen.disconnect();
      resize.disconnect();
      window.removeEventListener("resize", measure);
      queries.forEach((q) => q.removeEventListener("change", onChange));
    };
  }, []);

  return (
    <div ref={root} className="relative space-y-6 stage:space-y-0" data-models={models === "ready" ? "on" : undefined}>
      {/* the models accompany the panels on the right half */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 hidden stage:block">
        <div ref={view} className="sticky top-16 h-[calc(100svh-4rem)]" style={{ width: area?.canvasW }}>
          {models !== "off" && area && (
            <div
              className={`absolute inset-0 transition-opacity duration-700 [mask-image:linear-gradient(to_right,transparent,#000_3rem)] ${
                models === "ready" ? "" : "opacity-0"
              }`}
            >
              <ProjectModels slugs={slugs} area={area} live={live} onReady={onReady} onLost={onLost} />
            </div>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
