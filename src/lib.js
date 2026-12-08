// Shared drawing helpers for the slides.
export const NS = 'http://www.w3.org/2000/svg';
export const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
};
export const txt = (svg, t, x, y, size = 20, fill = '#333', weight = 400, anchor = 'middle') => {
  const e = el('text', {x, y, 'font-size': size, fill, 'font-weight': weight, 'text-anchor': anchor}, svg);
  e.textContent = t; return e;
};
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => { x = clamp(x); return x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2; };
export const seg = (t, a, b) => ease((t - a) / (b - a));
export const lerp = (a, b, f) => a + (b - a) * f;
export function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
export function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }
export function cloud(g, cx, cy, rx, ry, n, seed, color = '#8fb6d8') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const wob = 1 + 0.18 * Math.sin(3 * a + 1.3) + 0.1 * Math.cos(5 * a);
    el('circle', {cx: cx + Math.cos(a) * d * rx * wob, cy: cy + Math.sin(a) * d * ry * wob, r: 2.2 + r() * 1.6, fill: color, opacity: 0.35 + r() * 0.4}, g);
  }
}
let defN = 0;
export const mref = (svg, m) => `url(#${svg.dataset.p}-${m})`;
export const arrowDefs = (svg) => {
  svg.dataset.p = 'mk' + (++defN);
  const defs = el('defs', {}, svg);
  for (const [id, c] of [['ah-k', '#222'], ['ah-r', '#c0392b'], ['ah-g', '#5a9e1b'], ['ah-b', '#005AA0'], ['ah-o', '#F26B43']]) {
    const m = el('marker', {id: `${svg.dataset.p}-${id}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse'}, defs);
    el('path', {d: 'M0,0 L10,5 L0,10 z', fill: c}, m);
  }
  return defs;
};
// Blue → light → orange sequential ramp (colour-blind safe), f in [0,1].
export function ramp(f) {
  f = clamp(f);
  const stops = [[0, [0, 74, 125]], [0.3, [60, 140, 190]], [0.5, [224, 230, 235]], [0.7, [233, 150, 100]], [1, [196, 85, 46]]];
  for (let i = 1; i < stops.length; i++) {
    if (f <= stops[i][0]) {
      const [a, ca] = stops[i - 1], [b, cb] = stops[i], u = (f - a) / (b - a);
      return `rgb(${ca.map((c, j) => Math.round(lerp(c, cb[j], u))).join(',')})`;
    }
  }
  return 'rgb(196,85,46)';
}
// 3D helpers: rotate around Y then X, project with a simple perspective camera.
export function project(p, yaw, pitch, cx, cy, scale = 1, dist = 6) {
  const cy_ = Math.cos(yaw), sy = Math.sin(yaw);
  let x = p[0] * cy_ + p[2] * sy, z = -p[0] * sy + p[2] * cy_, y = p[1];
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = y * cp - z * sp, z2 = y * sp + z * cp;
  const k = dist / (dist + z2);
  return [cx + x * k * scale, cy - y2 * k * scale, z2, k];
}
