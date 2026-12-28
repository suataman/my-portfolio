/**
 * Shared clock of the project scene. Scrolling sets `target`, the canvas damps
 * `time` towards it and the 3D models read it. `elapsed` drives their idle motion.
 */
export const stage = { time: 0, target: 0, elapsed: 0, pointer: { x: 0, y: 0 } };

/** One unit of time per project: it rests for HOLD, then hands over during MOVE. */
export const HOLD = 0.45;
export const MOVE = 1 - HOLD;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Clock value for the viewport centre at `y`, given the panel centres. The nearest
 * panel `i` stays within its rest span (i … i + HOLD), so the handover only happens
 * when another panel becomes the nearest, and it plays at the damping speed.
 */
export function timeAt(centres: number[], y: number) {
  const last = centres.length - 1;
  if (last < 1) return HOLD / 2;
  let i = 0;
  while (i < last - 1 && y > centres[i + 1]) i++;
  const at = Math.min(last + 0.5, Math.max(-0.5, i + (y - centres[i]) / (centres[i + 1] - centres[i])));
  const nearest = Math.min(last, Math.max(0, Math.round(at)));
  return nearest + clamp01(at - nearest + 0.5) * HOLD;
}

/** Where project `i` of `count` is: `enter` 0→1 as it arrives, `exit` 0→1 as it leaves, `rest` 0→1 while its panel passes. */
export function phaseOf(i: number, count: number, time: number) {
  const enter = i === 0 ? 1 : clamp01((time - (i - 1 + HOLD + MOVE * 0.22)) / (MOVE * 0.78));
  const exit = i === count - 1 ? 0 : clamp01((time - (i + HOLD)) / (MOVE * 0.62));
  const rest = clamp01((time - i) / HOLD);
  return {
    enter: 1 - (1 - enter) ** 3,
    exit: exit * exit * (3 - 2 * exit),
    rest,
    visible: enter > 0 && exit < 1,
  };
}
