// 消消乐的规则，不碰画面。格子是对象 {k 种类, sp 特殊, lid 在蒸笼里, wall 饼干砖}；sp：1 横扫 2 竖扫 3 炸开 4 彩虹糖
export const C3 = 7, R3 = 8, N3 = C3 * R3;
const plain = o => o && !o.lid && !o.wall && o.sp !== 4, movable = o => o && !o.lid && !o.wall;
export const near = i => { const c = i % C3, r = i / C3 | 0, o = []; if (c) o.push(i - 1); if (c < C3 - 1) o.push(i + 1); if (r) o.push(i - C3); if (r < R3 - 1) o.push(i + C3); return o; };
export function runs(g) {
  const out = [], scan = (n, m, at, dir) => { for (let a = 0; a < n; a++) for (let b = 0; b < m;) { const o = g[at(a, b)]; let e = b + 1; if (plain(o)) while (e < m && plain(g[at(a, e)]) && g[at(a, e)].k === o.k) e++; if (plain(o) && e - b >= 3) out.push({ dir, k: o.k, cells: Array.from({ length: e - b }, (_, i) => at(a, b + i)) }); b = e; } };
  scan(R3, C3, (r, c) => r * C3 + c, 1); scan(C3, R3, (c, r) => r * C3 + c, 2); return out;
}
// 从一批要消的格子出发，把连锁的特殊点心都引爆。fx 记下画面要演的东西
function blast(g, set, fx) {
  const q = [...set], done = new Set(), add = i => { if (g[i] && !set.has(i)) { set.add(i); q.push(i); } };
  while (q.length) { const i = q.pop(), o = g[i]; if (!o || done.has(i) || o.lid || o.wall) continue; done.add(i); const c = i % C3, r = i / C3 | 0;
    if (o.sp === 1) { fx.push(['row', i]); for (let x = 0; x < C3; x++) add(r * C3 + x); } if (o.sp === 2) { fx.push(['col', i]); for (let y = 0; y < R3; y++) add(y * C3 + c); }
    if (o.sp === 3) { fx.push(['boom', i, 1]); for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (x >= 0 && y >= 0 && x < C3 && y < R3) add(y * C3 + x); }
    if (o.sp === 4 && !o.used) { const cnt = {}; g.forEach(p => { if (plain(p)) cnt[p.k] = (cnt[p.k] || 0) + 1; }); const k = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; fx.push(['rain', i, k]); g.forEach((p, j) => { if (plain(p) && p.k === k) add(j); }); }
  }
}
// 结算一批：返回 {gone 消掉的格子, open 打开的蒸笼, broke 碎掉的砖, made 新做出的特殊点心, fx}；会直接改 g
function commit(g, set, made, fx) {
  blast(g, set, fx); const open = new Set(), broke = new Set(), gone = [];
  for (const i of set) { const o = g[i]; if (!o) continue; if (o.wall) broke.add(i); else if (o.lid) open.add(i); else gone.push(i); }
  for (const i of gone) if (!made.some(m => m[0] === i && !m[2])) for (const j of near(i)) if (g[j]?.wall) broke.add(j); else if (g[j]?.lid) open.add(j);
  for (const m of made) for (const j of near(m[0])) if (g[j]?.wall) broke.add(j); else if (g[j]?.lid) open.add(j);
  const out = { gone: gone.map(i => [i, g[i]]), open: [...open].map(i => g[i]), broke: [...broke].map(i => [i, g[i]]), made, fx };
  for (const i of gone) g[i] = null; for (const i of broke) g[i] = null; for (const o of out.open) o.lid = 0; return out;
}
export function step(g, swap = []) { // 自然形成的三连
  const R = runs(g); if (!R.length) return null; const set = new Set(), made = [], fx = [], used = new Set();
  for (const r of R) r.cells.forEach(i => set.add(i));
  for (const r of [...R].sort((a, b) => b.cells.length - a.cells.length)) { if (used.has(r)) continue; const x = R.find(q => q !== r && !used.has(q) && q.dir !== r.dir && q.cells.some(i => r.cells.includes(i))), n = r.cells.length; let sp = 0, at = r.cells.find(i => swap.includes(i)) ?? r.cells[n >> 1]; if (n >= 5) sp = 4; else if (x) { sp = 3; at = x.cells.find(i => r.cells.includes(i)); used.add(x); } else if (n === 4) sp = r.dir; used.add(r); if (sp && !g[at].sp && !made.some(m => m[0] === at)) made.push([at, { k: r.k, sp }]); }
  const out = commit(g, set, made, fx); for (const [i, o] of made) g[i] = o; return out;
}
export const canSwap = (g, a, b) => movable(g[a]) && movable(g[b]) && near(a).includes(b);
// 交换。返回 null 表示换了也消不了（调用方负责换回来），否则返回第一批结算
export function swap(g, a, b) {
  if (!canSwap(g, a, b)) return null; const A = g[a], B = g[b]; g[a] = B; g[b] = A; const s = [A.sp, B.sp], set = new Set([a, b]), fx = [], c = b % C3, r = b / C3 | 0, row = y => { if (y < 0 || y >= R3) return; fx.push(['row', y * C3 + c]); for (let x = 0; x < C3; x++) set.add(y * C3 + x); }, col = x => { if (x < 0 || x >= C3) return; fx.push(['col', r * C3 + x]); for (let y = 0; y < R3; y++) set.add(y * C3 + x); };
  if (s.includes(4)) { const R = A.sp === 4 ? A : B, o = R === A ? B : A; A.used = B.used = 1; const ri = R === A ? b : a; if (o.sp === 4) { fx.push(['all', b]); g.forEach((p, i) => p && set.add(i)); } else { fx.push(['rain', ri, o.k]); g.forEach((p, i) => { if (plain(p) && p.k === o.k) { set.add(i); if (o.sp && !p.sp) p.sp = o.sp === 3 ? 3 : 1 + (i & 1); } }); } return commit(g, set, [], fx); }
  if (s[0] && s[1]) { const bombs = s.filter(x => x === 3).length; A.sp = B.sp = 0; if (bombs === 2) { fx.push(['boom', b, 2]); for (let y = r - 2; y <= r + 2; y++) for (let x = c - 2; x <= c + 2; x++) if (x >= 0 && y >= 0 && x < C3 && y < R3) set.add(y * C3 + x); } else if (bombs) for (const d of [-1, 0, 1]) { row(r + d); col(c + d); } else { row(r); col(c); } return commit(g, set, [], fx); }
  const out = step(g, [a, b]); if (!out) { g[a] = A; g[b] = B; } return out;
}
export function fire(g, set) { return commit(g, new Set(set), [], []); }
// 往下掉并补满。make(col) 造新点心；返回 {fall:[[对象, 到哪格]], fresh:[[对象, 到哪格, 从上方第几个]]}
export function drop(g, make) {
  const fall = [], fresh = []; for (let c = 0; c < C3; c++) { let w = R3 - 1; for (let r = R3 - 1; r >= 0; r--) { const o = g[r * C3 + c]; if (!o) continue; if (r !== w) { g[w * C3 + c] = o; g[r * C3 + c] = null; fall.push([o, w * C3 + c]); } w--; } for (let n = 0; w >= 0; w--, n++) { const o = make(); g[w * C3 + c] = o; fresh.push([o, w * C3 + c, n]); } } return { fall, fresh };
}
export function moves(g) {
  const out = []; for (let i = 0; i < N3; i++) for (const j of [i % C3 < C3 - 1 ? i + 1 : -1, i + C3 < N3 ? i + C3 : -1]) { if (j < 0 || !movable(g[i]) || !movable(g[j])) continue; const a = g[i], b = g[j]; if (a.sp === 4 || b.sp === 4 || (a.sp && b.sp)) { out.push([i, j, 30]); continue; } if (a.k === b.k) continue; g[i] = b; g[j] = a; const R = runs(g); g[i] = a; g[j] = b; if (R.length) out.push([i, j, R.reduce((s, r) => s + r.cells.length + (r.cells.length > 3 ? 4 : 0) + r.cells.reduce((t, x) => t + ((x === i ? b : x === j ? a : g[x]).sp ? 7 : 0), 0), 0)]); } return out;
}
export function mix(g, R) { const at = g.map((o, i) => plain(o) ? i : -1).filter(i => i >= 0); for (let t = 0; t < 200; t++) { const L = at.map(i => g[i]); for (let i = L.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[L[i], L[j]] = [L[j], L[i]]; } at.forEach((c, n) => g[c] = L[n]); if (!runs(g).length && moves(g).length) return true; } return false; }
/* ---------- 关卡 ---------- */
const FAM = [[4, 10, 11], [2, 14], [5, 8, 9], [1, 15], [0, 12, 6], [7], [13], [3]]; // 同一组颜色相近，一关里每组只出一种，免得看花眼
export function level3(n, R) {
  const gift = n > 5 && n % 5 === 1, kinds = n < 3 || gift ? 5 : 6, fam = [...FAM].map(f => [R(), f[R() * f.length | 0]]).sort((a, b) => a[0] - b[0]).slice(0, kinds).map(f => f[1]);
  const wave = (n - 1) % 5, hard = Math.min(1, n / 40), ng = n < 3 ? 1 : n < 8 ? 2 : 3, goals = fam.slice(0, ng).map(k => [k, 0]), walls = n >= 4 && wave !== 0 && wave !== 2 ? Math.min(12, 4 + (n >> 2)) : 0, lids = n >= 6 && !gift && wave !== 1 && wave !== 4 ? Math.min(14, 5 + (n >> 2)) : 0;
  const m0 = Math.round(24 - 6 * hard - (wave === 4 ? 2 : 0)), m = m0 + (n > 2 ? 1 : 0) + (n < 5 ? 2 : 0) + Math.round(4 * hard), each = Math.round(m0 * ([0, 1.12, .92, .72][ng] + hard * [0, .3, .17, .1][ng]) * (kinds === 5 ? 1.28 : 1) * (n < 5 ? .88 : wave === 4 ? 1.08 : wave === 0 ? .9 : 1)); goals.forEach(g => g[1] = each); if (walls) goals.push([17, walls]); if (lids) goals.push([16, lids]);
  return { n, kinds: fam, moves: m, goals: goals.slice(-4), walls, lids };
}
export function deal3(L, R) {
  let g; const mk = () => ({ k: L.kinds[R() * L.kinds.length | 0], sp: 0, lid: 0, wall: 0 });
  do { g = []; for (let i = 0; i < N3; i++) { let o; do o = mk(); while ((i % C3 > 1 && g[i - 1].k === o.k && g[i - 2].k === o.k) || (i >= C3 * 2 && g[i - C3].k === o.k && g[i - C3 * 2].k === o.k)); g.push(o); }
    const low = Array.from({ length: N3 }, (_, i) => i).filter(i => i >= C3 * 3), pick = () => low.splice(R() * low.length | 0, 1)[0]; for (let i = 0; i < L.walls; i++) { const o = g[pick()]; o.wall = 1; o.k = 17; } for (let i = 0; i < L.lids; i++) g[pick()].lid = 1;
  } while (runs(g).length || moves(g).length < 3); return { g, mk };
}
