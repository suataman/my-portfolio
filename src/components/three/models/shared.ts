"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { phaseOf, stage } from "@/lib/stage";
import type { Palette } from "../palette";

export type ModelProps = { index: number; count: number; palette: Palette };
export type Phase = ReturnType<typeof phaseOf>;

/** Light ceramic shell and dark trim, shared by every model so they read as one set. */
export const SHELL = "#d9e4e6";
export const TRIM = "#27424f";

/** Runs `animate` only while the project is on stage and hides the model otherwise. */
export function useModel(
  { index, count }: Pick<ModelProps, "index" | "count">,
  animate: (group: Group, phase: Phase, elapsed: number, delta: number, input: typeof stage) => void,
) {
  const ref = useRef<Group>(null);
  useFrame((state, delta) => {
    const group = ref.current;
    if (!group) return;
    const phase = phaseOf(index, count, stage.time);
    group.visible = phase.visible;
    if (phase.visible) animate(group, phase, state.clock.elapsedTime, Math.min(delta, 1 / 30), stage);
  });
  return ref;
}

/** Deterministic pseudo-random in 0..1, so every visit looks the same. */
export const seeded = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
