"use client";

import { useEffect, useRef } from "react";
import { createRoot, extend, useFrame, useThree } from "@react-three/fiber";
import { ExtrudeGeometry, Mesh, ShaderMaterial, Shape, Vector2, Vector3 } from "three";
import { fragmentShader, vertexShader } from "./glass-shader";

// Registering only what is used keeps the rest of Three.js out of the bundle
extend({ Mesh });

/** Canvas size relative to the plate, so the tilted corners are not cropped. */
const BLEED = 1.24;
const PLATE = { width: 2, height: 2.5, radius: 0.15 };
const FOV = 30;
const CAMERA_Z = (PLATE.height * BLEED) / 2 / Math.tan((FOV * Math.PI) / 360);

function slabGeometry() {
  const bevel = 0.035;
  const w = PLATE.width / 2 - bevel;
  const h = PLATE.height / 2 - bevel;
  const r = PLATE.radius;
  const shape = new Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(w, h - r);
  shape.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-w + r, h);
  shape.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-w, -h + r);
  shape.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  const depth = 0.1;
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 14,
  });
  // Front face at z = 0, where the camera framing is calculated
  return geometry.translate(0, 0, -depth - bevel);
}

/** Theme tokens are hex strings; the shader works directly in display space. */
function readColor(styles: CSSStyleDeclaration, name: string, target: Vector3) {
  let hex = styles.getPropertyValue(name).trim().replace("#", "");
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
  const n = Number.parseInt(hex, 16);
  if (hex.length === 6 && !Number.isNaN(n)) {
    target.set(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }
}

function createMaterial() {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uBg: { value: new Vector3() },
      uSurface: { value: new Vector3() },
      uAccent: { value: new Vector3() },
      uSpec: { value: new Vector3(0.93, 1, 0.95) },
      uLight: { value: new Vector2(-1.5, 1.7) },
    },
  });
}

function syncTheme(material: ShaderMaterial) {
  const styles = getComputedStyle(document.documentElement);
  readColor(styles, "--bg", material.uniforms.uBg.value);
  readColor(styles, "--surface", material.uniforms.uSurface.value);
  readColor(styles, "--accent", material.uniforms.uAccent.value);
}

type Slab = { geometry: ExtrudeGeometry; material: ShaderMaterial };

function GlassSlab({ geometry, material }: Slab) {
  const mesh = useRef<Mesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const canvas = useThree((s) => s.gl.domElement);
  const target = useRef({ rx: 0.05, ry: -0.12, lx: 0.55, ly: 0.75 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (window.scrollY > window.innerHeight) return;
      const box = canvas.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = 0.5 - (e.clientY - box.top) / box.height;
      target.current = {
        ry: ((e.clientX / window.innerWidth) * 2 - 1) * 0.24,
        rx: ((e.clientY / window.innerHeight) * 2 - 1) * 0.15,
        lx: Math.max(-1.5, Math.min(1.5, x * PLATE.width * BLEED)),
        ly: Math.max(-1.6, Math.min(1.6, y * PLATE.height * BLEED)),
      };
      invalidate();
    };
    const theme = new MutationObserver(() => {
      syncTheme(material);
      invalidate();
    });
    theme.observe(document.documentElement, { attributeFilter: ["class"] });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      theme.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [canvas, invalidate, material]);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    // Clamped: after an idle pause the first delta can be seconds long
    const k = 1 - Math.exp(-Math.min(delta, 1 / 30) * 5);
    const { rotation } = mesh.current;
    const light = mesh.current.material as ShaderMaterial;
    const l = light.uniforms.uLight.value as Vector2;
    const t = target.current;
    const rest = Math.abs(t.rx - rotation.x) + Math.abs(t.ry - rotation.y) + Math.abs(t.lx - l.x) + Math.abs(t.ly - l.y);
    rotation.x += (t.rx - rotation.x) * k;
    rotation.y += (t.ry - rotation.y) * k;
    l.set(l.x + (t.lx - l.x) * k, l.y + (t.ly - l.y) * k);
    // Render on demand: the loop stops as soon as the slab settles
    if (rest > 0.002) invalidate();
  });

  return <mesh ref={mesh} geometry={geometry} material={material} />;
}

/** The hero's glass slab. Fills its parent and calls `onReady` once the first frame is on screen. */
export default function GlassScene({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    el.append(canvas);

    const geometry = slabGeometry();
    const material = createMaterial();
    syncTheme(material);

    const root = createRoot(canvas);
    const size = () => ({ width: el.clientWidth, height: el.clientHeight, top: 0, left: 0 });
    const lost = () => alive && onLost();
    canvas.addEventListener("webglcontextlost", lost);

    const configure = () =>
      root.configure({
        gl: { antialias: true, alpha: true, powerPreference: "low-power" },
        frameloop: "demand",
        dpr: [1, 1.5],
        camera: { fov: FOV, position: [0, 0, CAMERA_Z] },
        size: size(),
      });

    const resize = new ResizeObserver(() => {
      if (alive && el.clientWidth > 0) void configure();
    });

    configure()
      .then(() => {
        if (!alive) return;
        root.render(<GlassSlab geometry={geometry} material={material} />);
        resize.observe(el);
        requestAnimationFrame(() => requestAnimationFrame(() => alive && onReady()));
      })
      .catch(lost);

    return () => {
      alive = false;
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      root.unmount();
      geometry.dispose();
      material.dispose();
      canvas.remove();
    };
  }, [onReady, onLost]);

  return <div ref={host} className="absolute -inset-[12%]" />;
}
