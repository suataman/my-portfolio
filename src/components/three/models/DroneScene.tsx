"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Object3D,
  TubeGeometry,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
} from "three";
import type { Terrain } from "../load-models";
import { ContactShadow } from "./ContactShadow";
import { seeded, useModel, type ModelProps } from "./shared";

/** Matches the crop of the map: 5.0 × 3.7 km. */
const W = 3.7;
const D = 2.7;
/** Height of the relief in scene units: true scale plus about 15 %. */
const RELIEF = 0.82;
const LOW = -0.4;
const BASE = LOW - 0.24;
/** Height of the flight above the ground below. */
const CLEARANCE = 0.86;
const TUBE = { segments: 220, radial: 6 };

/** Height of the surface at scene position (x, z). */
function sampler({ heights, columns, rows }: Terrain) {
  const at = (i: number, j: number) => heights[j * columns + i] / 65535;
  return (x: number, z: number) => {
    const u = Math.min(columns - 1.001, Math.max(0, (x / W + 0.5) * (columns - 1)));
    const v = Math.min(rows - 1.001, Math.max(0, (z / D + 0.5) * (rows - 1)));
    const i = Math.floor(u);
    const j = Math.floor(v);
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * (u - i);
    const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * (u - i);
    return LOW + (top + (bottom - top) * (v - j)) * RELIEF;
  };
}

function surface({ columns, rows }: Terrain, heightAt: (x: number, z: number) => number) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const x = (i / (columns - 1) - 0.5) * W;
      const z = (j / (rows - 1) - 0.5) * D;
      positions.push(x, heightAt(x, z), z);
      uvs.push(i / (columns - 1), 1 - j / (rows - 1));
    }
  }
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < columns - 1; i++) {
      const a = j * columns + i;
      index.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The straight cut sides of the block: rock in bands, darker towards the base. */
function sides({ columns, rows }: Terrain, heightAt: (x: number, z: number) => number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const index: number[] = [];
  const rim = new Color("#a97c5c");
  const bands = ["#8a5f47", "#9b7054", "#6f4c3b", "#4a342b"].map((c) => new Color(c));
  const wall = (n: number, at: (k: number) => [number, number]) => {
    const first = positions.length / 3;
    for (let k = 0; k <= n; k++) {
      const [x, z] = at(k / n);
      const top = heightAt(x, z);
      // level strata, clipped by the surface
      const levels = [top, ...[-0.3, -0.42, -0.53].map((y) => Math.min(y, top)), BASE];
      levels.forEach((y, l) => {
        positions.push(x, y, z);
        const c = l === 0 ? rim : bands[l - 1];
        colors.push(c.r, c.g, c.b);
      });
      if (k === 0) continue;
      for (let l = 0; l < levels.length - 1; l++) {
        const a = first + (k - 1) * levels.length + l;
        const b = a + levels.length;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  };
  const [x, z] = [W / 2, D / 2];
  wall(columns - 1, (u) => [-x + u * W, z]);
  wall(columns - 1, (u) => [x - u * W, -z]);
  wall(rows - 1, (u) => [x, z - u * D]);
  wall(rows - 1, (u) => [-x, -z + u * D]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  flat.computeVertexNormals();
  return flat;
}

/** The ground track, draped over the surface, and the smoother flight line above it. */
function routes(heightAt: (x: number, z: number) => number) {
  const plan = new CatmullRomCurve3(
    [[-1.6, 0.72], [-1.0, 0.3], [-0.45, 0.55], [0.1, 0.05], [0.65, 0.3], [1.05, -0.3], [1.5, -0.75]].map(
      ([x, z]) => new Vector3(x, 0, z),
    ),
  );
  const points = plan.getSpacedPoints(TUBE.segments);
  const ground = points.map((p) => new Vector3(p.x, heightAt(p.x, p.z) + 0.025, p.z));
  const flight = points.map((p, i) => {
    const near = ground.slice(Math.max(0, i - 25), i + 26);
    const mean = near.reduce((sum, q) => sum + q.y, 0) / near.length;
    return new Vector3(p.x, mean + CLEARANCE, p.z);
  });
  return { ground: new CatmullRomCurve3(ground), flight: new CatmullRomCurve3(flight) };
}

const dummy = new Object3D();
const point = new Vector3();
const ahead = new Vector3();
const below = new Vector3();

/** Project 3: a drone finding its way over real terrain from what its camera sees. Scrolling flies it. */
export function DroneScene({ index, count, palette, asset, terrain }: ModelProps & { asset: Group; terrain: Terrain }) {
  const heightAt = useMemo(() => sampler(terrain), [terrain]);
  const land = useMemo(() => surface(terrain, heightAt), [terrain, heightAt]);
  const rock = useMemo(() => sides(terrain, heightAt), [terrain, heightAt]);
  const path = useMemo(() => routes(heightAt), [heightAt]);
  const track = useMemo(() => new TubeGeometry(path.ground, TUBE.segments, 0.018, TUBE.radial), [path]);
  /** Landmarks the camera can lock onto. */
  const landmarks = useMemo(
    () =>
      Array.from({ length: 120 }, (_, i) => {
        const x = (seeded(i + 40) - 0.5) * (W - 0.15);
        const z = (seeded(i + 240) - 0.5) * (D - 0.15);
        return new Vector3(x, heightAt(x, z) + 0.015, z);
      }),
    [heightAt],
  );
  const propellers = useMemo(
    () => [1, 2, 3, 4].map((n) => asset.getObjectByName(`quadrocopter_propeller_${n}_object`)).filter((p) => !!p),
    [asset],
  );
  useEffect(() => () => [land, rock, track].forEach((g) => g.dispose()), [land, rock, track]);

  const drone = useRef<Group>(null);
  const view = useRef<Mesh>(null);
  const features = useRef<InstancedMesh>(null);

  const ref = useModel({ index, count }, (group, { enter, exit, rest }, t, delta, { pointer }) => {
    if (!drone.current || !view.current || !features.current) return;
    group.position.set(0.1 - exit * 1.2, (1 - enter) * -2.6 - 0.42 + exit * 1.2, -exit * 5 - (1 - enter) * 1.5);
    group.rotation.set(0.62 - (1 - enter) * 0.5 - pointer.y * 0.05, -0.42 + (1 - enter) * 0.9 - exit * 0.7 + pointer.x * 0.1, 0);
    group.scale.setScalar(0.9 - exit * 0.5);

    const u = 0.06 + rest * 0.88;
    path.flight.getPointAt(u, point);
    path.flight.getPointAt(Math.min(1, u + 0.02), ahead);
    drone.current.position.copy(point);
    drone.current.position.y += Math.sin(t * 1.9) * 0.018;
    // the nose is the model's +z
    drone.current.rotation.set(
      0.08 + Math.sin(t * 1.3) * 0.03,
      Math.atan2(ahead.x - point.x, ahead.z - point.z),
      Math.sin(t * 1.1) * 0.03,
      "YXZ",
    );
    propellers.forEach((p, i) => p.rotateZ((i % 2 ? 31 : -31) * delta));

    // The camera's view reaches down to the ground below
    const drop = Math.max(0.05, drone.current.position.y - heightAt(point.x, point.z));
    view.current.position.set(point.x, drone.current.position.y - drop / 2, point.z);
    view.current.scale.set(drop, drop, drop);

    // The estimated trajectory grows behind the drone
    path.ground.getPointAt(u, below);
    track.setDrawRange(0, Math.floor(u * TUBE.segments) * TUBE.radial * 6);

    // Landmarks light up while they are in view
    landmarks.forEach((f, i) => {
      const near = Math.max(0, 1 - Math.hypot(f.x - below.x, f.z - below.z) / 0.72);
      dummy.position.copy(f);
      dummy.scale.setScalar(0.4 + Math.sqrt(near) * 1.5);
      dummy.updateMatrix();
      features.current!.setMatrixAt(i, dummy.matrix);
    });
    features.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={ref}>
      <mesh geometry={land}>
        <meshStandardMaterial map={terrain.map} color={palette.dark ? "#a9b4ba" : "#cdd2d4"} roughness={0.96} envMapIntensity={0.6} />
      </mesh>
      <mesh geometry={rock}>
        <meshStandardMaterial vertexColors roughness={1} side={DoubleSide} envMapIntensity={0.6} />
      </mesh>
      <ContactShadow position={[0, BASE - 0.03, 0]} width={W * 1.35} depth={D * 1.35} opacity={palette.dark ? 0.6 : 0.28} />
      <mesh geometry={track}>
        <meshBasicMaterial color={palette.dark ? palette.accent : "#ffb35c"} toneMapped={false} />
      </mesh>
      <instancedMesh ref={features} args={[undefined, undefined, landmarks.length]} frustumCulled={false}>
        <sphereGeometry args={[0.015, 8, 6]} />
        <meshBasicMaterial color={palette.dark ? palette.hud : "#5cf2c8"} toneMapped={false} />
      </instancedMesh>

      <group ref={drone}>
        <primitive object={asset} scale={1.6} />
      </group>
      {/* a four-sided pyramid one unit high, scaled to the height above ground */}
      <mesh ref={view}>
        <coneGeometry args={[0.52, 1, 4, 1, true]} />
        <meshBasicMaterial color={palette.dark ? palette.hud : "#5cf2c8"} transparent opacity={0.22} side={DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
