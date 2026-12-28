"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type Group,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { ContactShadow } from "./ContactShadow";
import { useModel, type ModelProps } from "./shared";

/** Two quick beats, then a rest. */
const beat = (t: number) => {
  const p = (t * 0.85) % 1;
  return Math.exp(-(((p - 0.12) / 0.06) ** 2)) + 0.6 * Math.exp(-(((p - 0.34) / 0.07) ** 2));
};

/**
 * The shape: a ball whose sides are lifted into two lobes, which leaves a soft
 * notch above and a soft point below. One smooth mapping, so there is no seam.
 */
function shape({ x, y, z }: Vector3, out: Vector3) {
  const lift = 0.76 * (x * x + 0.028) ** 0.25;
  return out.set(x * 1.02, 0.84 * y + lift - 0.4, z * 0.74 * (0.9 + 0.1 * y)).multiplyScalar(0.84);
}

/** The mapped sphere with exact normals and a warm top-to-tip gradient. */
function heartGeometry() {
  const geometry = new SphereGeometry(1, 128, 96);
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const colors: number[] = [];
  const [deep, coral, mix] = [new Color("#c81f3a"), new Color("#ff6a58"), new Color()];
  const [v, t1, t2, a, b, du, dv] = Array.from({ length: 7 }, () => new Vector3());
  const e = 0.001;
  const step = (tangent: Vector3, sign: number, out: Vector3) =>
    shape(out.copy(v).addScaledVector(tangent, sign * e).normalize(), out);
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    t1.set(0, 0, 1).cross(v);
    if (t1.lengthSq() < 1e-6) t1.set(1, 0, 0);
    t1.normalize();
    t2.crossVectors(v, t1);
    du.subVectors(step(t1, 1, a), step(t1, -1, b));
    dv.subVectors(step(t2, 1, a), step(t2, -1, b));
    du.cross(dv).normalize();
    normal.setXYZ(i, du.x, du.y, du.z);
    shape(v, a);
    position.setXYZ(i, a.x, a.y, a.z);
    mix.lerpColors(deep, coral, Math.min(1, Math.max(0, (a.y + 0.55 + a.x * 0.25) / 1.15)));
    colors.push(mix.r, mix.g, mix.b);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

/** A warm glow along the silhouette, as light would bleed through candy. */
function addGlow(shader: WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <emissivemap_fragment>",
    `#include <emissivemap_fragment>
    totalEmissiveRadiance += vec3(1.0, 0.36, 0.3) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * 0.45;
    totalEmissiveRadiance += diffuseColor.rgb * 0.07;`,
  );
}

/** A ring around the heart that carries one pulse, like a heartbeat in orbit. */
function orbitGeometry() {
  const radius = 1.3;
  /* [angle from the front, height] of the blip */
  const blip = [[-0.5, 0], [-0.3, 0], [-0.22, 0.09], [-0.12, -0.11], [0, 0.34], [0.12, -0.2], [0.22, 0.04], [0.32, 0]];
  const points = blip.map(([a, h]) => new Vector3(Math.sin(a) * radius, h, Math.cos(a) * radius));
  const from = blip.at(-1)![0];
  const to = blip[0][0] + Math.PI * 2;
  for (let i = 1; i < 40; i++) {
    const a = from + ((to - from) * i) / 40;
    points.push(new Vector3(Math.sin(a) * radius, 0, Math.cos(a) * radius));
  }
  return new TubeGeometry(new CatmullRomCurve3(points, true, "catmullrom", 0.15), 420, 0.014, 8, true);
}

/** Project 2: a plump, glossy heart that beats, circled by a pulse line. */
export function HeartModel({ index, palette }: ModelProps) {
  const body = useMemo(() => heartGeometry(), []);
  const orbit = useMemo(() => orbitGeometry(), []);
  useEffect(() => () => [body, orbit].forEach((g) => g.dispose()), [body, orbit]);
  const heart = useRef<Group>(null);
  const ring = useRef<Group>(null);

  const ref = useModel({ index }, (_, __, t, ___, { pointer }) => {
    if (!heart.current || !ring.current) return;
    const pulse = beat(t);
    heart.current.rotation.set(0.05 - pointer.y * 0.12, -0.28 + Math.sin(t * 0.35) * 0.22 + pointer.x * 0.24, 0.07);
    // squash and stretch: the beat swells it wider than it grows tall
    heart.current.scale.set(1.45 * (1 + pulse * 0.06), 1.45 * (1 + pulse * 0.045), 1.45 * (1 + pulse * 0.06));
    heart.current.position.y = 0.08 + Math.sin(t * 0.9) * 0.025;
    // the blip sways across the front
    ring.current.rotation.y = Math.sin(t * 0.45) * 0.7;
  });

  return (
    <group ref={ref}>
      <group ref={heart}>
        <mesh geometry={body}>
          <meshPhysicalMaterial
            vertexColors
            roughness={0.34}
            clearcoat={1}
            clearcoatRoughness={0.26}
            envMapIntensity={0.9}
            onBeforeCompile={addGlow}
          />
        </mesh>
      </group>
      <group rotation={[0.26, 0, -0.14]} position-y={-0.06}>
        <group ref={ring}>
          <mesh geometry={orbit}>
            <meshBasicMaterial color={palette.dark ? palette.hud : "#12a983"} toneMapped={false} />
          </mesh>
        </group>
      </group>
      <ContactShadow position={[0, -1.28, 0]} width={2.3} depth={1.2} opacity={palette.dark ? 0.6 : 0.24} />
    </group>
  );
}
