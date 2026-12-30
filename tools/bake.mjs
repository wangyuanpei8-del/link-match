// 把点心雕成网格，烘好每个顶点的环境遮蔽和影子，输出 assets/board.bin（棋盘用）、assets/hero/*.bin（图鉴放大用，一种一个文件）、assets/shadow.png、js/sweets.js
// 用法：npm install 之后 node bake.mjs [只做某几个的名字，仅预览用]
import fs from 'node:fs'; import zlib from 'node:zlib'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import os from 'node:os';
import { MeshoptSimplifier as MS } from 'meshoptimizer'; import { SWEETS } from './sweets.mjs';
const H = .0085, KEY = (v => v.map(x => x / Math.hypot(...v)))([-.5, .95, .42]), SH = 96, LIMIT = 3600;
export function mesh(part, all) {
  const { d } = part, B = 8, X = [-.62, -.06, -.62], N = [146, 128, 146].map(n => Math.ceil(n / B) * B), nx = N[0] + 1, ny = N[1] + 1, nz = N[2] + 1, F = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k);
  const active = [], half = B * H / 2, rad = half * Math.sqrt(3) * 1.9 + .02;
  for (let k = 0; k < N[2]; k += B) for (let j = 0; j < N[1]; j += B) for (let i = 0; i < N[0]; i += B) if (Math.abs(d(X[0] + i * H + half, X[1] + j * H + half, X[2] + k * H + half)) < rad) active.push([i, j, k]);
  for (const [i, j, k] of active) for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const q = at(i + a, j + b, k + c); if (F[q] === 1) F[q] = d(X[0] + (i + a) * H, X[1] + (j + b) * H, X[2] + (k + c) * H); }
  const id = new Int32Array(F.length).fill(-1), pos = [], idx = [], e = H * .35;
  const grad = (x, y, z) => { const a = d(x + e, y, z) - d(x - e, y, z), b = d(x, y + e, z) - d(x, y - e, z), c = d(x, y, z + e) - d(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)]; };
  for (const [I, J, K] of active) for (let k = K; k < K + B; k++) for (let j = J; j < J + B; j++) for (let i = I; i < I + B; i++) {
    let mask = 0, n = 0, sx = 0, sy = 0, sz = 0; const v = []; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) mask |= 1 << c; } if (!mask || mask === 255) continue;
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b) && (v[c] < 0) !== (v[c | b] < 0)) { const t = v[c] / (v[c] - v[c | b]); sx += (c & 1) + (b === 1 ? t : 0); sy += (c >> 1 & 1) + (b === 2 ? t : 0); sz += (c >> 2) + (b === 4 ? t : 0); n++; }
    let p = [X[0] + (i + sx / n) * H, X[1] + (j + sy / n) * H, X[2] + (k + sz / n) * H];
    for (let r = 0; r < 3; r++) { const g = grad(...p), s = Math.max(-H * .5, Math.min(H * .5, d(...p) / Math.max(g[3], .4))); p = p.map((q, u) => q - g[u] * s); }
    id[at(i, j, k)] = pos.length / 3; pos.push(...p);
  }
  for (const [I, J, K] of active) for (let k = K; k < K + B; k++) for (let j = J; j < J + B; j++) for (let i = I; i < I + B; i++) {
    const a = F[at(i, j, k)] < 0; const q = (b, A, C, D, E) => { if (a === (F[b] < 0)) return; const v = [id[A], id[C], id[D], id[E]]; if (v.some(x => x < 0)) return; a ? idx.push(v[0], v[1], v[2], v[0], v[2], v[3]) : idx.push(v[0], v[2], v[1], v[0], v[3], v[2]); };
    if (j && k) q(at(i + 1, j, k), at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k));
    if (i && k) q(at(i, j + 1, k), at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1));
    if (i && j) q(at(i, j, k + 1), at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k));
  }
  // 埋在别的零件里面、永远看不到的三角形删掉
  const nV = pos.length / 3, hid = new Uint8Array(nV), others = all.filter(p => p !== part); for (let v = 0; v < nV; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; hid[v] = y < -.004 || others.some(o => o.d(x, y, z) < -.012) ? 1 : 0; }
  const I2 = []; for (let t = 0; t < idx.length; t += 3) if (!(hid[idx[t]] && hid[idx[t + 1]] && hid[idx[t + 2]])) I2.push(idx[t], idx[t + 1], idx[t + 2]);
  const at2 = new Float32Array(nV * 6); for (let v = 0; v < nV; v++) { const p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], g = grad(...p), c = part.c(...p); at2.set([g[0], g[1], g[2], c[0], c[1], c[2]], v * 6); }
  return { pos: new Float32Array(pos), at: at2, idx: new Uint32Array(I2) };
}
function light(all) {
  const U = (x, y, z) => { let m = 9; for (const p of all) m = Math.min(m, p.d(x, y, z)); return m; };
  const shade = (x, y, z, k = 9) => { let r = 1, t = .02; for (let i = 0; i < 110 && t < 1.05; i++) { const h = U(x + KEY[0] * t, y + KEY[1] * t, z + KEY[2] * t); r = Math.min(r, .5 + .5 * k * h / t); if (r <= 0) return 0; t += Math.max(.008, Math.min(.03, h * .4)); } r = Math.max(0, Math.min(1, r)); return r * r * (3 - 2 * r); };
  const ao = (p, n, floor) => { let o = 0, w = 1; for (const s of [.02, .05, .1, .17]) { const x = p[0] + n[0] * s, y = p[1] + n[1] * s, z = p[2] + n[2] * s; let h = U(x, y, z); if (floor) h = Math.min(h, y + .01); o += w * Math.max(0, s - h) / s; w *= .72; } return Math.max(0, 1 - o * .52); };
  return { shade, ao };
}
function make(k) {
  const [name, , f] = SWEETS[k], parts = f(), L = light(parts), out = {};
  const raw = parts.map(p => mesh(p, parts));
  for (const [lod, err, cw] of [['board', .0027, .17], ['hero', .0009, .1]]) {
    let V, I, k2 = 1; do { V = []; I = []; let base = 0; // 棋盘用的每种不超过 LIMIT 个三角形，超了就再简化一轮
    raw.forEach((m, q) => {
      const p = parts[q]; if (!m.idx.length) return; let [ids] = MS.simplifyWithAttributes(m.idx, m.pos, 3, m.at, 6, [cw * .45, cw * .45, cw * .45, cw, cw, cw], null, 0, err * k2, ['ErrorAbsolute']);
      if (lod === 'board') { const back = v => m.at[v * 6 + 1] * .852 + m.at[v * 6 + 2] * .523 < -.45, K = []; for (let i = 0; i < ids.length; i += 3) if (!(back(ids[i]) && back(ids[i + 1]) && back(ids[i + 2]))) K.push(ids[i], ids[i + 1], ids[i + 2]); ids = K; } // 棋盘上永远看不到的背面不要
      const map = new Map(); for (const v of ids) { if (!map.has(v)) { map.set(v, base + map.size); const P = [...m.pos.subarray(v * 3, v * 3 + 3)], A = m.at.subarray(v * 6, v * 6 + 6), n = [A[0], A[1], A[2]], o = n.map((x, i) => P[i] + x * .006); V.push([P, n, [A[3], A[4], A[5]], p.g, L.ao(P, n, true), n[0] * KEY[0] + n[1] * KEY[1] + n[2] * KEY[2] < -.2 ? 0 : L.shade(...o), p.t, p.n]); } I.push(map.get(v)); } base += map.size;
    }); k2 *= 1.18; } while (lod === 'board' && I.length / 3 > LIMIT);
    const b = Buffer.alloc(V.length * 20); V.forEach(([P, n, c, g, ao, sh, t, gr], i) => { const o = i * 20; for (let a = 0; a < 3; a++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, P[a])) * 32767), o + a * 2); b.writeInt8(Math.round(n[a] * 127), o + 8 + a); b.writeUInt8(Math.round(Math.max(0, Math.min(1, c[a])) * 255), o + 12 + a); } [g, ao, sh, t, gr].forEach((v, a) => b.writeUInt8(Math.round(Math.max(0, Math.min(1, v)) * 255), [o + 15, o + 16, o + 17, o + 18, o + 19][a])); });
    const ib = Buffer.from(V.length > 65535 ? new Uint32Array(I).buffer : new Uint16Array(I).buffer); if (V.length > 65535) throw Error(name + ' 顶点太多'); out[lod] = { v: b, i: ib, nv: V.length, ni: I.length };
  }
  const sh = Buffer.alloc(SH * SH); for (let y = 0; y < SH; y++) for (let x = 0; x < SH; x++) { const px = (x + .5) / SH - .5, pz = (y + .5) / SH - .5; sh[y * SH + x] = 255 * Math.min(1, (L.shade(px, .004, pz, 5) * .72 + .28) * (.35 + .65 * L.ao([px, 0, pz], [0, 1, 0], false))); }
  for (let n = 0; n < 2; n++) { const c = Buffer.from(sh); for (let y = 1; y < SH - 1; y++) for (let x = 1; x < SH - 1; x++) { let a = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) a += c[(y + j) * SH + x + i] * (2 - Math.abs(i)) * (2 - Math.abs(j)); sh[y * SH + x] = a / 16; } }
  let top = 0; for (const m of raw) for (const v of m.idx) top = Math.max(top, m.pos[v * 3 + 1]);
  return { k, name, out, sh, top };
}
export function png(w, h, g) { const T = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; }), crc = b => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; }, ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); }; const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; const raw = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) g.copy(raw, y * (w + 1) + 1, y * w, y * w + w); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', zlib.deflateSync(raw, { level: 9 })), ch('IEND', Buffer.alloc(0))]); }
if (isMainThread) {
  const t0 = Date.now(), jobs = SWEETS.map((_, i) => i), res = [], n = Math.min(os.cpus().length, 8);
  await Promise.all(Array.from({ length: n }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: 1 }); const next = () => { if (!jobs.length) { w.terminate(); ok(); } else w.postMessage(jobs.shift()); }; w.on('message', r => { if (r !== 'ready') { res[r.k] = r; console.log(r.name, '棋盘', r.out.board.ni / 3, '图鉴', r.out.hero.ni / 3, '三角形，高', r.top.toFixed(2)); } next(); }); w.on('error', no); })));
  const A = new URL('../assets/', import.meta.url), meta = SWEETS.map(([id, name, , c1, c2], k) => ({ id, name, c1, c2, top: +res[k].top.toFixed(3) }));
  for (const lod of ['board', 'hero']) { const vs = [], is = []; let vo = 0, io = 0; res.forEach((r, k) => { const o = r.out[lod]; meta[k][lod] = [vo, o.ni, io]; vs.push(Buffer.from(o.v)); is.push(Buffer.from(o.i)); vo += o.nv; io += o.ni; }); const vb = Buffer.concat(vs), ib = Buffer.concat(is), hd = Buffer.alloc(8); hd.writeUInt32LE(vb.length, 0); hd.writeUInt32LE(ib.length, 4); if (lod === 'board') fs.writeFileSync(new URL(lod + '.bin', A), Buffer.concat([hd, vb, ib])); else res.forEach((r, k) => { const o = r.out.hero, h = Buffer.alloc(8); h.writeUInt32LE(o.v.length, 0); h.writeUInt32LE(o.i.length, 4); fs.mkdirSync(new URL('hero/', A), { recursive: true }); fs.writeFileSync(new URL(`hero/${r.name}.bin`, A), Buffer.concat([h, Buffer.from(o.v), Buffer.from(o.i)])); meta[k].hero = [0, o.ni, 0]; }); console.log(lod, vo, '顶点', io / 3, '三角形', ((vb.length + ib.length) / 1024 | 0) + 'KB'); }
  const at = Buffer.alloc(SH * 5 * SH * 5); res.forEach((r, k) => { for (let y = 0; y < SH; y++) Buffer.from(r.sh).copy(at, ((k / 5 | 0) * SH + y) * SH * 5 + (k % 5) * SH, y * SH, y * SH + SH); }); fs.writeFileSync(new URL('shadow.png', A), png(SH * 5, SH * 5, at));
  fs.writeFileSync(new URL('../js/sweets.js', import.meta.url), '// 由 tools/bake.mjs 生成，不要手改\nexport const SWEETS = ' + JSON.stringify(meta).replaceAll('},{', '},\n{') + ';\n'); console.log((Date.now() - t0) / 1000 + ' 秒');
} else { await MS.ready; parentPort.on('message', k => parentPort.postMessage(make(k))); parentPort.postMessage('ready'); }
