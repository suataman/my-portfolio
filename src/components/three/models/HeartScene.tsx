"use client";

import { useRef } from "react";
import type { Group } from "three";
import { ContactShadow } from "./ContactShadow";
import { beat } from "./HeartModel";
import { useModel, type ModelProps } from "./shared";

/** Project 2: an anatomical heart that beats. */
export function HeartScene({ index, count, palette, asset }: ModelProps & { asset: Group }) {
  const heart = useRef<Group>(null);

  const ref = useModel({ index, count }, (_, { enter, exit }, t, __, { pointer }) => {
    if (!heart.current) return;
    const gather = enter * (1 - exit);
    const pulse = beat(t) * 0.045 * gather;
    heart.current.rotation.set(
      0.06 - pointer.y * 0.1,
      -0.32 + Math.sin(t * 0.35) * 0.2 + pointer.x * 0.2 + (1 - enter) * 1.6 - exit * 1.4,
      0,
    );
    heart.current.scale.setScalar(Math.max(0.001, gather * (1 + pulse)));
  });

  return (
    <group ref={ref}>
      <group ref={heart} position-y={0.06}>
        <primitive object={asset} scale={2.55} />
      </group>
      <ContactShadow position={[0, -1.38, 0]} width={2} depth={1.2} opacity={palette.dark ? 0.55 : 0.25} />
    </group>
  );
}
