"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";
import { scan, stage } from "@/lib/stage";
import type { Palette } from "../palette";

export type ModelProps = { index: number; palette: Palette };

/** Light ceramic shell and dark trim, shared by every model so they read as one set. */
export const SHELL = "#d9e4e6";
export const TRIM = "#27424f";

/** How fast `rest` catches up with the scroll: settled in about 0.2 s. */
const FOLLOW = 18;

/** Animates a model while it is on stage, in the sweep or at rest. */
export function useModel(
  { index }: Pick<ModelProps, "index">,
  animate: (group: Group, rest: number, elapsed: number, delta: number, input: typeof stage) => void,
) {
  const ref = useRef<Group>(null);
  const rest = useRef(0.5);
  const onStage = useRef(false);
  useFrame((_, delta) => {
    const group = ref.current;
    if (!group || (scan.to !== index && !(scan.from === index && scan.p < 1))) {
      onStage.current = false;
      return;
    }
    // follows the scroll while its panel is the current one, and holds where it was otherwise
    if (stage.index === index) {
      rest.current = onStage.current ? MathUtils.damp(rest.current, stage.rest, FOLLOW, Math.min(delta, 0.1)) : stage.rest;
    }
    onStage.current = true;
    animate(group, rest.current, stage.elapsed, Math.min(delta, 1 / 30), stage);
  });
  return ref;
}

/** Deterministic pseudo-random in 0..1, so every visit looks the same. */
export const seeded = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
