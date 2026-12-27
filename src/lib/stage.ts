/** Shared clock of the pinned project scene. GSAP writes the time while scrolling, the 3D models read it. */
export const stage = { time: 0, pointer: { x: 0, y: 0 } };

/** One unit of time per project: it rests for HOLD, then hands over during MOVE. */
export const HOLD = 0.45;
export const MOVE = 1 - HOLD;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Where project `i` of `count` is: `enter` 0→1 as it arrives, `exit` 0→1 as it leaves, `rest` 0→1 while on stage. */
export function phaseOf(i: number, count: number, time: number) {
  const enter = i === 0 ? 1 : clamp01((time - (i - 1 + HOLD + MOVE * 0.22)) / (MOVE * 0.78));
  const exit = i === count - 1 ? 0 : clamp01((time - (i + HOLD)) / (MOVE * 0.62));
  const rest = clamp01((time - (i - MOVE * 0.4)) / (HOLD + MOVE * 0.7));
  return {
    enter: 1 - (1 - enter) ** 3,
    exit: exit * exit * (3 - 2 * exit),
    rest,
    visible: enter > 0 && exit < 1,
  };
}
