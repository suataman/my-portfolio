"use client";

import { useEffect, useRef } from "react";
import { createRoot, type ReconcilerRoot } from "@react-three/fiber";
import type { ToneMapping } from "three";

type Props = {
  children: React.ReactNode;
  /** true: render every frame. false: only when something calls invalidate(). */
  live?: boolean;
  fov: number;
  distance: number;
  /** Omitted: no tone mapping. */
  toneMapping?: ToneMapping;
  className?: string;
  onReady?: () => void;
  onLost?: () => void;
};

/**
 * Minimal R3F canvas. Using createRoot instead of <Canvas> keeps unused parts of
 * Three.js out of the bundle. Fills its positioned parent.
 */
export function SceneCanvas({ children, live = false, fov, distance, toneMapping, className, onReady, onLost }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null);
  const latest = useRef({ children, live, onReady, onLost });
  const configure = useRef<() => Promise<unknown>>(undefined);

  useEffect(() => {
    latest.current = { children, live, onReady, onLost };
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    el.append(canvas);
    const r = createRoot(canvas);
    const lost = () => alive && latest.current.onLost?.();
    canvas.addEventListener("webglcontextlost", lost);

    const apply = async () =>
      r.configure({
        gl: {
          antialias: true,
          alpha: true,
          powerPreference: "low-power",
          ...(toneMapping !== undefined && { toneMapping }),
        },
        flat: true,
        frameloop: latest.current.live ? "always" : "demand",
        dpr: [1, 1.5],
        camera: { fov, position: [0, 0, distance] },
        size: { width: el.clientWidth, height: el.clientHeight, top: 0, left: 0 },
      });
    configure.current = apply;

    const resize = new ResizeObserver(() => {
      if (alive && root.current && el.clientWidth > 0) void apply();
    });

    apply()
      .then(() => {
        if (!alive) return;
        root.current = r;
        r.render(latest.current.children);
        resize.observe(el);
        requestAnimationFrame(() => requestAnimationFrame(() => alive && latest.current.onReady?.()));
      })
      .catch(lost);

    return () => {
      alive = false;
      root.current = null;
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      r.unmount();
      canvas.remove();
    };
  }, [fov, distance, toneMapping]);

  useEffect(() => {
    root.current?.render(children);
  }, [children]);

  useEffect(() => {
    if (root.current) void configure.current?.();
  }, [live]);

  return <div ref={host} className={className} />;
}
