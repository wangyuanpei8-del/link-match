// 有向距离场的小工具箱：所有点心都用这些形状拼出来。单位：一格 = 1，y 朝上，z 朝玩家。
export const { sin, cos, abs, min, max, sqrt, hypot, atan2, PI, floor, exp, pow, sign } = Math;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 5915587); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 16, 0x5bd1e995); return ((h ^ h >>> 14) >>> 0) / 4294967296; };
export const rnd = (i, k = 0) => h3(i, k, 7);
export function noise(x, y, z) { // -1..1
  const i = floor(x), j = floor(y), k = floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const L = (p, q, t) => p + (q - p) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), a), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c) * 2 - 1;
}
export const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .3 + noise(x * 4.3, y * 4.3, z * 4.3) * .15;
export function cell(x, y, z) { // 到最近种子点的距离，做饭粒和气孔用
  const i = floor(x), j = floor(y), k = floor(z); let m = 9;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const u = i + a, v = j + b, w = k + c, dx = u + h3(u, v, w) - x, dy = v + h3(u + 91, v, w) - y, dz = w + h3(u, v + 57, w) - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
  return sqrt(m);
}
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ball = (x, y, z, r) => hypot(x, y, z) - r;
export const egg = (x, y, z, a, b, c) => { const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
export const box = (x, y, z, a, b, c, r) => { const u = abs(x) - a + r, v = abs(y) - b + r, w = abs(z) - c + r; return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - r; };
export const cyl = (x, y, z, R, h, r) => { const u = hypot(x, z) - R + r, v = abs(y) - h + r; return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - r; };
export const cone = (x, y, z, r0, r1, h, r) => { const t = clamp(y / h), R = mix(r0, r1, t), k = 1 / hypot(1, (r1 - r0) / h), u = (hypot(x, z) - R) * k + r, v = abs(y - h / 2) - h / 2 + r; return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - r; };
export const caps = (x, y, z, a, b, r) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)); return hypot(px - ux * t, py - uy * t, pz - uz * t) - r; };
export const torus = (x, y, z, R, r) => hypot(hypot(x, z) - R, y) - r;
// 圆角三角形（中心在原点，尖朝上），R 是中心到边的距离
export const tri = (x, y, R, r) => { const q = R - r; return smax(smax(-y - q, .8660254 * x + .5 * y - q, r * 1.6), -.8660254 * x + .5 * y - q, r * 1.6) - r; };
export const rx = a => { const c = cos(a), s = sin(a); return (x, y, z) => [x, c * y + s * z, -s * y + c * z]; };
export const ry = a => { const c = cos(a), s = sin(a); return (x, y, z) => [c * x - s * z, y, s * x + c * z]; };
export const rz = a => { const c = cos(a), s = sin(a); return (x, y, z) => [c * x + s * y, -s * x + c * y, z]; };
// 把一组零件整体挪动、旋转：f 把世界坐标变成零件自己的坐标
export const pose = (parts, f) => parts.map(p => ({ ...p, d: (x, y, z) => { const q = f(x, y, z); return p.d(q[0], q[1], q[2]); }, c: (x, y, z) => { const q = f(x, y, z); return p.c(q[0], q[1], q[2]); } }));
