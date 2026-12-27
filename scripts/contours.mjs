// Generates public/images/contours.svg, the terrain map behind the page.
// Run: node scripts/contours.mjs
import { writeFileSync } from "node:fs";

const W = 1600, H = 2000, STEP = 20, LEVELS = 15;
const cols = W / STEP + 1, rows = H / STEP + 1;

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y);
  const f = x - i, g = y - j;
  const u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const low = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return top + (low - top) * v;
};
const field = Array.from({ length: rows }, (_, r) =>
  Array.from({ length: cols }, (_, c) => {
    const x = c * STEP, y = r * STEP;
    return noise(x / 430 + 3.1, y / 430 + 7.7) * 0.72 + noise(x / 190 + 11, y / 190 + 5) * 0.28;
  }),
);
const flat = field.flat();
const min = Math.min(...flat), max = Math.max(...flat);

/** Marching squares: segments per cell, then joined end to end into polylines. */
function trace(level) {
  const next = new Map();
  const key = (p) => p.map((n) => n.toFixed(1)).join(",");
  const add = (a, b) => {
    for (const [p, q] of [[a, b], [b, a]]) {
      const k = key(p);
      if (!next.has(k)) next.set(k, { p, to: [] });
      next.get(k).to.push(key(q));
    }
  };
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const x = c * STEP, y = r * STEP;
      const a = field[r][c], b = field[r][c + 1], d = field[r + 1][c + 1], e = field[r + 1][c];
      const at = (m, n) => (level - m) / (n - m);
      const pts = [];
      if (a > level !== b > level) pts.push([x + STEP * at(a, b), y]);
      if (b > level !== d > level) pts.push([x + STEP, y + STEP * at(b, d)]);
      if (d > level !== e > level) pts.push([x + STEP * at(e, d), y + STEP]);
      if (e > level !== a > level) pts.push([x, y + STEP * at(a, e)]);
      for (let i = 0; i + 1 < pts.length; i += 2) add(pts[i], pts[i + 1]);
    }
  }
  const lines = [];
  const walk = (start) => {
    const line = [next.get(start).p];
    let k = start;
    for (;;) {
      const node = next.get(k);
      const n = node.to.pop();
      if (n === undefined) break;
      const other = next.get(n);
      other.to.splice(other.to.indexOf(k), 1);
      line.push(other.p);
      k = n;
    }
    if (line.length > 6) lines.push(line);
  };
  for (const [k, n] of next) if (n.to.length === 1) walk(k); // open lines first
  for (const [k, n] of next) if (n.to.length) walk(k);
  return lines;
}

/** Quadratic curves through the midpoints: smooth, and half the points. */
const toPath = (line) => {
  const p = line.filter((_, i) => i % 2 === 0 || i === line.length - 1);
  const f = (n) => Math.round(n);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    d += `Q${f(p[i][0])} ${f(p[i][1])} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`;
  }
  return d + `L${f(p.at(-1)[0])} ${f(p.at(-1)[1])}`;
};

// Every fifth line is heavier, as on a printed topographic map
let thin = "", index = "";
for (let i = 1; i < LEVELS; i++) {
  const d = trace(min + ((max - min) * i) / LEVELS).map(toPath).join("");
  if (i % 5 === 0) index += d;
  else thin += d;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#000"><path stroke-width="1" stroke-opacity=".6" d="${thin}"/><path stroke-width="1.8" d="${index}"/></svg>`;
writeFileSync(new URL("../public/images/contours.svg", import.meta.url), svg);
console.log(`${(svg.length / 1024).toFixed(1)} KB`);
