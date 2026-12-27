"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { canRun3D, SCENE_QUERY } from "@/lib/can-run-3d";
import { gsap, HOVER_QUERY, MOTION_QUERY, useGSAP } from "@/lib/gsap";

const GlassScene = dynamic(() => import("./three/GlassScene"), { ssr: false });

/**
 * The hero's signature moment: a YOLO-style detection box locks onto the
 * avatar once on page load, the same way the UAV tracker locks onto a target.
 * Plate, avatar and box sit at different depths and follow the cursor. The
 * plate starts as CSS and is swapped for the WebGL slab on capable desktops.
 */
export function Viewfinder({ label, status, alt }: { label: string; status: string; alt: string }) {
  const root = useRef<HTMLDivElement>(null);
  const conf = useRef<HTMLSpanElement>(null);
  const [scene, setScene] = useState<"off" | "loading" | "ready">("off");
  const onReady = useCallback(() => setScene("ready"), []);
  const onLost = useCallback(() => setScene("off"), []);

  // Three.js never competes with the first paint: it loads on the first cursor
  // movement after the page has loaded, or a few seconds later if there is none
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", start);
      if (canRun3D()) setScene("loading");
    };
    const arm = () => {
      window.addEventListener("pointermove", start, { once: true, passive: true });
      timer = setTimeout(start, 4000);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });

    const query = window.matchMedia(SCENE_QUERY);
    const onChange = () => !query.matches && setScene("off");
    query.addEventListener("change", onChange);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", arm);
      window.removeEventListener("pointermove", start);
      query.removeEventListener("change", onChange);
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY, () => {
        const counter = { value: 0 };
        const write = () => {
          if (conf.current) conf.current.textContent = counter.value.toFixed(2);
        };
        write();
        gsap.to(counter, { value: 0.98, duration: 1.1, delay: 0.5, ease: "power3.out", onUpdate: write });
      });

      mm.add(HOVER_QUERY, () => {
        const layers = gsap.utils.toArray<HTMLElement>("[data-depth]", root.current).map((el) => ({
          depth: Number(el.dataset.depth),
          x: gsap.quickTo(el, "x", { duration: 0.7, ease: "power3.out" }),
          y: gsap.quickTo(el, "y", { duration: 0.7, ease: "power3.out" }),
        }));
        gsap.set("[data-plate]", { transformPerspective: 1100 });
        const tiltX = gsap.quickTo("[data-plate]", "rotationX", { duration: 0.8, ease: "power3.out" });
        const tiltY = gsap.quickTo("[data-plate]", "rotationY", { duration: 0.8, ease: "power3.out" });

        const onMove = (e: PointerEvent) => {
          if (window.scrollY > window.innerHeight) return;
          const nx = (e.clientX / window.innerWidth) * 2 - 1;
          const ny = (e.clientY / window.innerHeight) * 2 - 1;
          for (const l of layers) {
            l.x(nx * l.depth);
            l.y(ny * l.depth * 0.7);
          }
          tiltX(ny * -8);
          tiltY(nx * 13);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => window.removeEventListener("pointermove", onMove);
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative mx-auto w-full max-w-[26rem] short:max-w-[22.5rem]">
      <div className="relative aspect-[4/5]">
        <div
          data-plate
          aria-hidden="true"
          className={`glass glass-plate absolute inset-0 rounded-[1.75rem] transition-opacity duration-700 ${
            scene === "ready" ? "opacity-0" : ""
          }`}
        />
        {scene !== "off" && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
              scene === "ready" ? "" : "opacity-0"
            }`}
          >
            <GlassScene onReady={onReady} onLost={onLost} />
          </div>
        )}

        <div data-depth="9" className="absolute inset-x-0 -bottom-[2%]">
          <Image
            src="/images/avatar-cartoon.png"
            alt={alt}
            width={549}
            height={623}
            priority
            sizes="(min-width: 768px) 23rem, 78vw"
            className="mx-auto w-[86%]"
          />
        </div>

        {/* detection box */}
        <div
          data-depth="20"
          aria-hidden="true"
          className="absolute top-[16%] right-[20%] bottom-[36%] left-[20%]"
        >
          <span className="corner tl" />
          <span className="corner tr" />
          <span className="corner bl" />
          <span className="corner br" />
          <span className="lock-frame absolute inset-0 border border-hud/55" />
          <span className="lock-label absolute -top-8 left-0 whitespace-nowrap rounded-sm bg-hud px-2 py-1 font-mono text-[0.72rem] font-medium text-accent-ink">
            {label} <span ref={conf}>0.98</span>
          </span>
        </div>

        <div
          data-depth="14"
          className="absolute bottom-3 left-3 flex items-center gap-2 rounded-md bg-bg/90 px-2.5 py-1.5 font-mono text-[0.7rem] text-hud"
        >
          <span className="pulse-dot size-1.5 rounded-full bg-hud" aria-hidden="true" />
          {status}
        </div>
      </div>
    </div>
  );
}
