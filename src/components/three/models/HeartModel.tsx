"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Object3D, SphereGeometry, Vector3, type InstancedMesh, type Mesh } from "three";
import { seeded, useModel, type ModelProps } from "./shared";

/** One bead per patient in the dataset (see `overview` in data.ts). */
const PATIENTS = 270;
const SIZE = 1.12;

/** Distance from the center to the heart surface along a unit direction (y up). */
function heartRadius({ x, y, z }: Vector3) {
  let lo = 0;
  let hi = 2;
  for (let i = 0; i < 24; i++) {
    const r = (lo + hi) / 2;
    const [a, b, c] = [x * r, z * r, y * r];
    const f = (a * a + 2.25 * b * b + c * c - 1) ** 3 - a * a * c ** 3 - 0.1125 * b * b * c ** 3;
    if (f < 0) lo = r;
    else hi = r;
  }
  return lo;
}

function coreGeometry() {
  const geometry = new SphereGeometry(1, 72, 54);
  const position = geometry.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    v.multiplyScalar(heartRadius(v) * SIZE * 0.94);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Beads spread evenly over the surface, plus where each one flies in from. */
function beads() {
  return Array.from({ length: PATIENTS }, (_, i) => {
    const y = 1 - ((i + 0.5) / PATIENTS) * 2;
    const ring = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    const dir = new Vector3(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    return {
      home: dir.clone().multiplyScalar(heartRadius(dir) * SIZE),
      away: dir.clone().multiplyScalar(2.6 + seeded(i) * 2.4),
      delay: seeded(i + 500) * 0.4,
      size: 0.86 + seeded(i + 900) * 0.28,
    };
  });
}

/** Two quick beats, then a rest. */
export const beat = (t: number) => {
  const p = (t * 0.85) % 1;
  return Math.exp(-(((p - 0.12) / 0.06) ** 2)) + 0.6 * Math.exp(-(((p - 0.34) / 0.07) ** 2));
};

const dummy = new Object3D();

/** Project 2: a heart assembled from 270 beads, one per patient. */
export function HeartModel({ index, count, palette }: ModelProps) {
  const core = useMemo(() => coreGeometry(), []);
  const patients = useMemo(() => beads(), []);
  const mesh = useRef<InstancedMesh>(null);
  const coreMesh = useRef<Mesh>(null);

  useLayoutEffect(() => {
    const [a, b] = palette.dark ? ["#c8452f", "#ffab78"] : ["#b23a22", "#f08a5c"];
    const [from, to, mix] = [new Color(a), new Color(b), new Color()];
    patients.forEach((_, i) => mesh.current!.setColorAt(i, mix.lerpColors(from, to, seeded(i + 1300) ** 1.6)));
    mesh.current!.instanceColor!.needsUpdate = true;
  }, [palette, patients]);

  const ref = useModel({ index, count }, (group, { enter, exit }, t, _, { pointer }) => {
    if (!mesh.current || !coreMesh.current) return;
    const gather = enter * (1 - exit);
    const pulse = beat(t) * 0.035 * gather;
    group.rotation.set(-0.06 - pointer.y * 0.1, -0.24 + Math.sin(t * 0.35) * 0.16 + pointer.x * 0.2 + (1 - enter) * 1.6 - exit * 1.4, 0);
    coreMesh.current.scale.setScalar(Math.max(0.001, gather ** 2 * (1 + pulse)));
    patients.forEach((p, i) => {
      const k = Math.min(1, Math.max(0, (gather - p.delay * (1 - gather)) / 1));
      dummy.position.lerpVectors(p.away, p.home, k).multiplyScalar(1 + pulse);
      dummy.scale.setScalar(p.size * (0.25 + 0.75 * k) * (1 + pulse * 3) * Math.min(1, gather * 5));
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={ref}>
      <mesh ref={coreMesh} geometry={core}>
        <meshStandardMaterial color={palette.dark ? "#4a1a18" : "#8c2f1e"} roughness={0.8} />
      </mesh>
      <instancedMesh ref={mesh} args={[undefined, undefined, PATIENTS]} frustumCulled={false}>
        <sphereGeometry args={[0.118, 20, 14]} />
        <meshStandardMaterial roughness={0.38} />
      </instancedMesh>
    </group>
  );
}
