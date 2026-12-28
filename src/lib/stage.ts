/**
 * Shared state of the project scene. Scrolling writes which project is nearest
 * the middle of the screen; the canvas scans from one model to the next on its
 * own clock. `elapsed` drives the idle motion.
 */
export const stage = {
  /** Project whose panel is nearest the viewport centre. */
  index: 0,
  /** 0→1 while that panel passes the centre. */
  rest: 0.5,
  /** Share of the viewport height the scene covers. */
  presence: 0,
  elapsed: 0,
  pointer: { x: 0, y: 0 },
};

/**
 * The scan between two models: `to` is revealed where the line has passed,
 * `from` remains where it has not (-1: nothing). `dir` 1 sweeps upwards.
 */
export const scan = { from: -1, to: -1, p: 1, dir: 1 };

/** Seconds for one sweep. */
const DURATION = 0.88;
/** How much faster a sweep that is already outdated finishes. */
const HURRY = 3.5;
/** The scene must cover this much of the screen before the first model is scanned in. */
const ENTER = 0.38;
/** Early in a sweep the incoming model is a sliver behind the line and can still be exchanged. */
const SWAP = 0.2;

/** Symmetric, so a sweep can turn around in place; gentle enough for the cut to be watched. */
export const ease = (p: number) => 0.5 - Math.cos(Math.PI * p) / 2;

/**
 * Advances the scan towards the current project. There is no queue: skipped
 * projects are never played, and going back reverses the sweep where it is.
 */
export function advanceScan(delta: number) {
  const { index, presence } = stage;
  if (presence <= 0) {
    // off screen: empty, so that coming back is a scan again
    Object.assign(scan, { from: -1, to: -1, p: 1 });
    return;
  }
  if (scan.to !== index) {
    const running = scan.p < 1;
    if (scan.to < 0) {
      if (presence >= ENTER) Object.assign(scan, { from: -1, to: index, p: 0, dir: 1 });
    } else if (!running) {
      Object.assign(scan, { from: scan.to, to: index, p: 0, dir: index > scan.to ? 1 : -1 });
    } else if (index === scan.from) {
      // the same picture seen from the other side: line, turn and depth all continue
      Object.assign(scan, { from: scan.to, to: index, p: 1 - scan.p, dir: -scan.dir });
    } else if (scan.p < SWAP) {
      scan.to = index;
    }
  }
  if (scan.p < 1) scan.p = Math.min(1, scan.p + (delta / DURATION) * (scan.to === index ? 1 : HURRY));
}

/** Which panel is nearest the viewport centre at `y`, and how far it has passed, given the panel centres. */
export function panelAt(centres: number[], y: number) {
  const last = centres.length - 1;
  if (last < 1) return { index: 0, rest: 0.5 };
  let i = 0;
  while (i < last - 1 && y > centres[i + 1]) i++;
  const at = Math.min(last + 0.5, Math.max(-0.5, i + (y - centres[i]) / (centres[i + 1] - centres[i])));
  const index = Math.min(last, Math.max(0, Math.round(at)));
  return { index, rest: Math.min(1, Math.max(0, at - index + 0.5)) };
}
