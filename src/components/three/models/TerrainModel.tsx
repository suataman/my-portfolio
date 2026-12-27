"use client";

import { useMemo, useRef } from "react";
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Object3D,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
  type Group,
  type InstancedMesh,
} from "three";
import { seeded, SHELL, TRIM, useModel, type ModelProps } from "./shared";

const W = 3.7;
const D = 2.7;
const BASE = -0.42;

const smooth = (t: number) => t * t * (3 - 2 * t);
function noise(x: number, y: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const h = (a: number, b: number) => seeded(a * 13.7 + b * 71.3);
  const u = smooth(x - i);
  const v = smooth(y - j);
  const top = h(i, j) + (h(i + 1, j) - h(i, j)) * u;
  const low = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * u;
  return top + (low - top) * v;
}
const heightAt = (x: number, z: number) =>
  noise(x * 0.95 + 5.2, z * 0.95 + 9.4) * 0.72 + noise(x * 2.3 + 1.5, z * 2.3 + 3.8) * 0.16 - 0.25;

/** A block of land: heightfield on top, straight cut sides. */
function terrainGeometry() {
  const nx = 96;
  const nz = 72;
  const positions: number[] = [];
  const index: number[] = [];
  const at = (i: number, j: number) => [(i / nx - 0.5) * W, (j / nz - 0.5) * D] as const;
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const [x, z] = at(i, j);
      positions.push(x, heightAt(x, z), z);
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      index.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
  }
  const wall = (points: (readonly [number, number])[]) => {
    points.forEach(([x, z], k) => {
      const start = positions.length / 3;
      positions.push(x, heightAt(x, z), z, x, BASE, z);
      if (k > 0) index.push(start - 2, start - 1, start, start, start - 1, start + 1);
    });
  };
  const along = (n: number, f: (k: number) => readonly [number, number]) => Array.from({ length: n + 1 }, (_, k) => f(k));
  wall(along(nx, (i) => at(i, nz)));
  wall(along(nx, (i) => at(nx - i, 0)));
  wall(along(nz, (j) => at(nx, nz - j)));
  wall(along(nz, (j) => at(0, j)));

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Contour lines drawn by height, matching the map behind the page. */
function terrainMaterial() {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      uLow: { value: new Color() },
      uHigh: { value: new Color() },
      uLine: { value: new Color() },
      uWarm: { value: new Color() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      varying vec3 vN;
      void main() {
        vPos = position;
        vN = normalize(normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLow;
      uniform vec3 uHigh;
      uniform vec3 uLine;
      uniform vec3 uWarm;
      varying vec3 vPos;
      varying vec3 vN;
      void main() {
        float top = smoothstep(0.35, 0.6, vN.y);
        float h = clamp((vPos.y + 0.2) / 0.75, 0.0, 1.0);
        float sun = max(dot(normalize(vN), normalize(vec3(0.75, 0.55, 0.25))), 0.0);
        vec3 col = mix(uLow, uHigh, h * 0.75 + sun * 0.25);
        col = mix(col, uWarm, pow(sun, 3.0) * 0.2 * top);
        float level = vPos.y * 18.0;
        float d = abs(fract(level - 0.5) - 0.5) / fwidth(level);
        col = mix(col, uLine, (1.0 - clamp(d - 0.25, 0.0, 1.0)) * 0.45 * top);
        col = mix(uLow * 0.8, col, 0.35 + 0.65 * top);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

const ALTITUDE = 0.55;
const PATH = new CatmullRomCurve3(
  [[-1.75, 1], [-1, 0.45], [-0.55, -0.45], [0.2, -0.65], [0.75, 0.05], [1.3, 0.35], [1.75, -0.35]].map(
    ([x, z]) => new Vector3(x, heightAt(x, z) + ALTITUDE, z),
  ),
);
const TUBE = { segments: 160, radial: 6 };

/** Landmarks the camera can lock onto. */
const FEATURES = Array.from({ length: 110 }, (_, i) => {
  const x = (seeded(i + 40) - 0.5) * (W - 0.2);
  const z = (seeded(i + 240) - 0.5) * (D - 0.2);
  return new Vector3(x, heightAt(x, z) + 0.012, z);
});

const dummy = new Object3D();
const point = new Vector3();
const ahead = new Vector3();

/** Project 3: a drone finding its way over terrain from what its camera sees. Scrolling flies it. */
export function TerrainModel({ index, count, palette }: ModelProps) {
  const terrain = useMemo(() => terrainGeometry(), []);
  const material = useMemo(() => {
    const m = terrainMaterial();
    m.uniforms.uLow.value.set(palette.dark ? "#143341" : "#a9c3cd");
    m.uniforms.uHigh.value.set(palette.dark ? "#3a6a75" : "#e9f2f2");
    m.uniforms.uLine.value.set(palette.hud);
    m.uniforms.uWarm.value.set(palette.dark ? "#ffb765" : "#ffc98f");
    return m;
  }, [palette]);
  const track = useMemo(() => new TubeGeometry(PATH, TUBE.segments, 0.014, TUBE.radial), []);
  const drone = useRef<Group>(null);
  const rotors = useRef<Group>(null);
  const features = useRef<InstancedMesh>(null);

  const ref = useModel({ index, count }, (group, { enter, exit, rest }, t, delta, { pointer }) => {
    if (!drone.current || !rotors.current || !features.current) return;
    group.position.set(exit * -1.2, (1 - enter) * -2.6 - 0.25 + exit * 1.2, -exit * 5 - (1 - enter) * 1.5);
    group.rotation.set(0.6 - (1 - enter) * 0.5 - pointer.y * 0.05, -0.5 + (1 - enter) * 0.9 - exit * 0.7 + pointer.x * 0.1, 0);
    group.scale.setScalar(0.93 - exit * 0.5);

    const u = 0.06 + rest * 0.88;
    PATH.getPointAt(u, point);
    PATH.getPointAt(Math.min(1, u + 0.02), ahead);
    drone.current.position.copy(point);
    drone.current.position.y += Math.sin(t * 1.9) * 0.018;
    drone.current.rotation.set(Math.sin(t * 1.3) * 0.04, Math.atan2(-(ahead.z - point.z), ahead.x - point.x), -0.08);
    rotors.current.children.forEach((r, i) => (r.rotation.y += delta * (i % 2 ? 24 : -24)));

    // The estimated trajectory grows behind the drone
    track.setDrawRange(0, Math.floor(u * TUBE.segments) * TUBE.radial * 6);

    // Landmarks light up while they are in view
    FEATURES.forEach((f, i) => {
      const near = Math.max(0, 1 - Math.hypot(f.x - point.x, f.z - point.z) / 0.72);
      dummy.position.copy(f);
      dummy.scale.setScalar(0.45 + Math.sqrt(near) * 1.5);
      dummy.updateMatrix();
      features.current!.setMatrixAt(i, dummy.matrix);
    });
    features.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={ref}>
      <mesh geometry={terrain} material={material} />
      <mesh geometry={track}>
        <meshBasicMaterial color={palette.accent} />
      </mesh>
      <instancedMesh ref={features} args={[undefined, undefined, FEATURES.length]} frustumCulled={false}>
        <sphereGeometry args={[0.017, 8, 6]} />
        <meshBasicMaterial color={palette.hud} />
      </instancedMesh>

      <group ref={drone}>
        <group scale={1.6}>
          <mesh scale={[1.3, 0.55, 0.9]}>
            <sphereGeometry args={[0.1, 24, 16]} />
            <meshStandardMaterial color={SHELL} roughness={0.4} />
          </mesh>
          <mesh position={[0.1, -0.045, 0]}>
            <sphereGeometry args={[0.034, 16, 12]} />
            <meshStandardMaterial color={palette.hud} emissive={palette.hud} emissiveIntensity={0.5} />
          </mesh>
          {[Math.PI / 4, -Math.PI / 4].map((r) => (
            <mesh key={r} rotation-y={r}>
              <boxGeometry args={[0.52, 0.02, 0.032]} />
              <meshStandardMaterial color={TRIM} roughness={0.5} />
            </mesh>
          ))}
          <group ref={rotors}>
            {[[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => (
              <group key={`${x}${z}`} position={[x * 0.184, 0.035, z * 0.184]}>
                <mesh>
                  <boxGeometry args={[0.24, 0.006, 0.022]} />
                  <meshStandardMaterial color={SHELL} roughness={0.5} />
                </mesh>
                <mesh>
                  <cylinderGeometry args={[0.12, 0.12, 0.003, 28]} />
                  <meshBasicMaterial color={palette.fg} transparent opacity={0.1} depthWrite={false} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
        {/* camera view cone, reaching down to the ground */}
        <mesh position={[0.1, -0.34, 0]} rotation-y={Math.PI / 4}>
          <coneGeometry args={[0.42, 0.6, 4, 1, true]} />
          <meshBasicMaterial color={palette.hud} transparent opacity={0.16} side={DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
