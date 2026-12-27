/** Media conditions for the WebGL scenes: a desktop-class pointer device that welcomes motion. */
export const SCENE_QUERY =
  "(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/** Checked before Three.js is downloaded, so weak devices never pay for it. */
export function canRun3D(): boolean {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (!window.matchMedia(SCENE_QUERY).matches) return false;
  if (nav.connection?.saveData) return false;
  if ((nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false;

  // Refuses software rendering, which would run the shader on the CPU
  const gl = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return true;
}

/**
 * Calls `start` once, on the first cursor movement or scroll after the page has
 * loaded, or 4 s later if there is none. Three.js never competes with the first paint.
 * Returns a cleanup function.
 */
export function afterFirstPaint(start: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(timer);
    window.removeEventListener("load", arm);
    window.removeEventListener("pointermove", run);
    window.removeEventListener("scroll", run);
  };
  const run = () => {
    cancel();
    start();
  };
  const arm = () => {
    window.addEventListener("pointermove", run, { passive: true });
    window.addEventListener("scroll", run, { passive: true });
    timer = setTimeout(run, 4000);
  };
  if (document.readyState === "complete") arm();
  else window.addEventListener("load", arm, { once: true });
  return cancel;
}
