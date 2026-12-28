"use client";

import { useRef } from "react";
import { MathUtils, type Group } from "three";
import { useModel, type ModelProps } from "./shared";
import { DetectionBox } from "./UavModel";

/** Project 1: a fixed-wing UAV banking gently, held by a detection box that trails it slightly. */
export function UavScene({ index, count, palette, asset }: ModelProps & { asset: Group }) {
  const craft = useRef<Group>(null);
  const bank = useRef<Group>(null);
  const lock = useRef<Group>(null);

  const ref = useModel({ index, count }, (group, { exit }, t, delta, { pointer }) => {
    if (!craft.current || !bank.current || !lock.current) return;
    // Leaves by banking past the camera, over the reader's left shoulder
    group.position.set(-exit * 5.5, exit * 1.1, exit * 5.2);
    const x = Math.sin(t * 0.55) * 0.1;
    const y = Math.sin(t * 0.8 + 1) * 0.07;
    craft.current.position.set(x, y, 0);
    craft.current.rotation.x = 0.44 - pointer.y * 0.08;
    // the nose is the model's +z: left and towards the reader
    craft.current.children[0].rotation.y = -0.92 + pointer.x * 0.14 - exit * 0.35;
    bank.current.rotation.z = Math.sin(t * 0.55 + 0.6) * 0.12 + exit * 0.9;
    bank.current.rotation.x = Math.sin(t * 0.8) * 0.025;
    // The tracker follows with a small lag
    lock.current.position.x = MathUtils.damp(lock.current.position.x, x, 2.2, delta);
    lock.current.position.y = MathUtils.damp(lock.current.position.y, y, 2.2, delta);
    lock.current.scale.setScalar(1 + exit * 0.8);
  });

  return (
    <group ref={ref}>
      <group ref={craft}>
        <group>
          <group ref={bank}>
            <primitive object={asset} scale={4.1} />
          </group>
        </group>
      </group>
      <group ref={lock}>
        <DetectionBox color={palette.hud} />
      </group>
    </group>
  );
}
