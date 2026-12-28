"use client";

import { useMemo, useRef } from "react";
import {
  ExtrudeGeometry,
  LatheGeometry,
  MathUtils,
  Matrix4,
  Shape,
  SplineCurve,
  Vector2,
  Vector3,
  type Group,
} from "three";
import { SHELL, TRIM, useModel, type ModelProps } from "./shared";

/** Nose along +x, up along +y, wings along z. */
function fuselageGeometry() {
  const profile = new SplineCurve(
    [
      [0, -1.2], [0.045, -1.15], [0.07, -0.75], [0.13, -0.15], [0.19, 0.3],
      [0.2, 0.55], [0.17, 0.8], [0.1, 0.98], [0, 1.04],
    ].map(([r, y]) => new Vector2(r, y)),
  );
  return new LatheGeometry(profile.getPoints(44).map((p) => p.setX(Math.max(p.x, 0))), 28).rotateZ(-Math.PI / 2);
}

function surfaceGeometry(outline: [number, number][], depth: number, vertical = false) {
  const shape = new Shape(outline.map(([a, b]) => new Vector2(a, b)));
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  }).translate(0, 0, -depth / 2);
  if (vertical) return geometry;
  // outline is [span, chord]: span → z, chord → x, thickness → y
  return geometry.applyMatrix4(
    new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(0, 1, 0)),
  );
}

const WING: [number, number][] = [
  [-1.95, -0.06], [-1.95, 0.14], [-0.5, 0.27], [0, 0.29], [0.5, 0.27], [1.95, 0.14], [1.95, -0.06], [0, -0.2],
];
const TAIL: [number, number][] = [[-0.62, -0.06], [-0.62, 0.05], [0, 0.16], [0.62, 0.05], [0.62, -0.06], [0, -0.1]];
const FIN: [number, number][] = [[-0.17, 0], [0.17, 0], [-0.02, 0.46], [-0.17, 0.46]];

/** Corner brackets of the detection box, as [x, y] signs. */
const CORNERS = [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const;
const BOX = { w: 1.95, h: 1.02, arm: 0.34, line: 0.022 };

export function DetectionBox({ color }: { color: string }) {
  return CORNERS.map(([sx, sy]) => (
    <group key={`${sx}${sy}`} position={[sx * BOX.w, sy * BOX.h, 0]}>
      <mesh position={[(-sx * BOX.arm) / 2, 0, 0]}>
        <boxGeometry args={[BOX.arm, BOX.line, BOX.line]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, (-sy * BOX.arm) / 2, 0]}>
        <boxGeometry args={[BOX.line, BOX.arm, BOX.line]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  ));
}

/** Project 1: a fixed-wing UAV in level flight, held by a detection box that trails it slightly. */
export function UavModel({ index, count, palette }: ModelProps) {
  const fuselage = useMemo(() => fuselageGeometry(), []);
  const wing = useMemo(() => surfaceGeometry(WING, 0.026), []);
  const tail = useMemo(() => surfaceGeometry(TAIL, 0.018), []);
  const fin = useMemo(() => surfaceGeometry(FIN, 0.018, true), []);
  const craft = useRef<Group>(null);
  const prop = useRef<Group>(null);
  const lock = useRef<Group>(null);

  const ref = useModel({ index, count }, (group, { exit }, t, delta, { pointer }) => {
    if (!craft.current || !prop.current || !lock.current) return;
    // Leaves by banking past the camera, over the reader's left shoulder
    group.position.set(-exit * 5.5, exit * 1.1, exit * 5.2);
    const x = Math.sin(t * 0.55) * 0.1;
    const y = Math.sin(t * 0.8 + 1) * 0.07;
    craft.current.position.set(x, y, 0);
    craft.current.rotation.set(
      0.3 + Math.sin(t * 0.55 + 0.6) * 0.07 + exit * 0.9 - pointer.y * 0.08,
      Math.PI + 0.62 + pointer.x * 0.14 - exit * 0.35,
      0.1 + Math.sin(t * 0.8) * 0.025,
    );
    prop.current.rotation.x += delta * 26;
    // The tracker follows with a small lag
    lock.current.position.x = MathUtils.damp(lock.current.position.x, x, 2.2, delta);
    lock.current.position.y = MathUtils.damp(lock.current.position.y, y, 2.2, delta);
    lock.current.scale.setScalar(1 + exit * 0.8);
  });

  return (
    <group ref={ref}>
      <group ref={craft}>
        <mesh geometry={fuselage}>
          <meshStandardMaterial color={SHELL} roughness={0.42} />
        </mesh>
        <mesh geometry={wing} position={[0.2, 0.16, 0]}>
          <meshStandardMaterial color={SHELL} roughness={0.42} />
        </mesh>
        <mesh geometry={tail} position={[-1.02, 0.06, 0]}>
          <meshStandardMaterial color={SHELL} roughness={0.42} />
        </mesh>
        <mesh geometry={fin} position={[-1.02, 0.05, 0]}>
          <meshStandardMaterial color={palette.accent} roughness={0.5} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[0.24, 0.24, side * 1.95]} rotation-x={side * 0.25}>
            <boxGeometry args={[0.18, 0.2, 0.022]} />
            <meshStandardMaterial color={palette.accent} roughness={0.5} />
          </mesh>
        ))}
        {/* camera gimbal */}
        <mesh position={[0.52, -0.2, 0]}>
          <sphereGeometry args={[0.115, 24, 18]} />
          <meshStandardMaterial color={TRIM} roughness={0.25} />
        </mesh>
        <mesh position={[0.61, -0.235, 0]} rotation-z={-0.35}>
          <sphereGeometry args={[0.048, 16, 12]} />
          <meshStandardMaterial color={palette.hud} emissive={palette.hud} emissiveIntensity={0.5} roughness={0.2} />
        </mesh>
        {/* propeller */}
        <group ref={prop} position={[1.05, 0, 0]}>
          <mesh>
            <sphereGeometry args={[0.055, 16, 12]} />
            <meshStandardMaterial color={TRIM} roughness={0.35} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.014, 0.78, 0.055]} />
            <meshStandardMaterial color={TRIM} roughness={0.5} />
          </mesh>
        </group>
        <mesh position={[1.05, 0, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.39, 0.39, 0.006, 40]} />
          <meshBasicMaterial color={palette.fg} transparent opacity={0.07} depthWrite={false} />
        </mesh>
      </group>

      <group ref={lock}>
        <DetectionBox color={palette.hud} />
      </group>
    </group>
  );
}
