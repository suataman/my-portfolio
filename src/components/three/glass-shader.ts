/** Volcanic glass: conchoidal ripples bend a HUD grid and catch a warm horizon light that follows the cursor. */
export const vertexShader = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vPosV;
varying vec2 vP;
varying float vFront;

void main() {
  vP = position.xy;
  vFront = smoothstep(0.7, 1.0, normal.z);
  vNormalV = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vPosV = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

export const fragmentShader = /* glsl */ `
precision highp float;

uniform vec3 uBg;
uniform vec3 uSurface;
uniform vec3 uHud;
uniform vec3 uWarm;
uniform vec2 uLight;

varying vec3 vNormalV;
varying vec3 vPosV;
varying vec2 vP;
varying float vFront;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

// Fracture rings spreading from two impact points, the way real obsidian breaks
float height(vec2 p) {
  float a = length(p - vec2(1.55, 1.75));
  float b = length(p - vec2(-1.7, -1.35));
  float bend = noise(p * 1.4) * 2.2;
  return sin(a * 7.0 + bend) * 0.030 * smoothstep(3.2, 0.4, a)
       + sin(b * 6.0 - bend) * 0.024 * smoothstep(2.6, 0.3, b);
}

float grid(vec2 p) {
  vec2 cell = p * 2.0;
  vec2 d = abs(fract(cell - 0.5) - 0.5) / fwidth(cell);
  return 1.0 - clamp(min(d.x, d.y) - 0.35, 0.0, 1.0);
}

void main() {
  vec2 e = vec2(0.01, 0.0);
  float h = height(vP);
  vec2 slope = vec2(height(vP + e.xy) - h, height(vP + e.yx) - h) / e.x;

  vec3 N = normalize(vNormalV - vec3(slope, 0.0) * vFront);
  vec3 V = normalize(-vPosV);
  vec2 toLight = uLight - vP;
  vec3 L = normalize(vec3(toLight, 0.75));
  float facing = max(dot(N, normalize(L + V)), 0.0);
  float near = exp(-dot(toLight, toLight) * 0.9);

  // The grid sits below the surface; two offsets give a hint of dispersion
  vec2 bend = -N.xy * 0.42;
  float gridA = grid(vP + bend);
  float gridB = grid(vP + bend * 1.12);

  vec3 col = mix(uBg, uSurface, 0.55 + 0.35 * (vP.y / 1.25) * vFront);
  col = mix(col, uHud, (0.10 + 0.42 * near) * gridA * vFront);
  col = mix(col, uWarm, (0.02 + 0.22 * near) * gridB * (1.0 - gridA) * vFront);
  col = mix(col, uWarm, pow(facing, 14.0) * 0.26);
  col = mix(col, mix(uWarm, vec3(1.0), 0.55), pow(facing, 120.0) * 0.5);

  // Beveled rim
  float rim = pow(1.0 - max(dot(normalize(vNormalV), V), 0.0), 1.6);
  col = mix(col, mix(uHud, uWarm, near), clamp(0.12 + rim * (0.5 + 1.2 * near), 0.0, 0.9) * (1.0 - vFront));

  // Dither, so the dark gradients do not band
  col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}
`;
