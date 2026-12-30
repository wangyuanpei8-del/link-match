// 连连看的规则，不碰画面。grid 是 rows×cols 的一维数组，-1 是空格，0 到 15 是点心，加 32 是关在蒸笼里的，99 是饼干砖
export const COLS = 7, ROWS = 10;
// 带存取的随机数：存档时记下 f.at()，恢复时 f.to(它)，后面的洗牌就和没退出过一样
export function rng(seed) { let a = seed >>> 0; const f = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.at = () => a; f.to = v => { a = v | 0; }; return f; }
export const shuffled = (a, R) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const free = (g, c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS || g[r * COLS + c] < 0;
function clear(g, c0, r0, c1, r1) { // 两点之间（不含两端）是否全空，必须同行或同列
  const dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0); let c = c0 + dc, r = r0 + dr;
  while (c !== c1 || r !== r1) { if (!free(g, c, r)) return false; c += dc; r += dr; } return true;
}
// 找最短的一条拐弯不超过两次的路，返回拐点数组 [[c,r],...]，没有就返回 null
export function path(g, a, b) {
  if (a === b || g[a] < 0 || g[a] > 15 || g[a] !== g[b]) return null;
  const c0 = a % COLS, r0 = a / COLS | 0, c1 = b % COLS, r1 = b / COLS | 0; let best = null, len = 1e9;
  const put = p => { const q = p.filter((v, i) => !i || v[0] !== p[i - 1][0] || v[1] !== p[i - 1][1]); let l = q.length * .1; for (let i = 1; i < q.length; i++) l += Math.abs(q[i][0] - q[i - 1][0]) + Math.abs(q[i][1] - q[i - 1][1]); if (l < len) { len = l; best = q; } };
  const same = (c, r, C, R) => c === C && r === R;
  for (let c = -1; c <= COLS; c++) if ((same(c, r0, c0, r0) || free(g, c, r0)) && (same(c, r1, c1, r1) || free(g, c, r1)) && (c === c0 || clear(g, c0, r0, c, r0)) && (c === c1 || clear(g, c1, r1, c, r1)) && (r0 === r1 ? c === c0 && clear(g, c0, r0, c1, r1) : clear(g, c, r0, c, r1))) put([[c0, r0], [c, r0], [c, r1], [c1, r1]]);
  for (let r = -1; r <= ROWS; r++) if ((same(c0, r, c0, r0) || free(g, c0, r)) && (same(c1, r, c1, r1) || free(g, c1, r)) && (r === r0 || clear(g, c0, r0, c0, r)) && (r === r1 || clear(g, c1, r1, c1, r)) && (c0 === c1 ? r === r0 && clear(g, c0, r0, c1, r1) : clear(g, c0, r, c1, r))) put([[c0, r0], [c0, r], [c1, r], [c1, r1]]);
  return best;
}
export function findMove(g) {
  const by = new Map(); g.forEach((k, i) => { if (k >= 0 && k < 16) (by.get(k) || by.set(k, []).get(k)).push(i); });
  let best = null, len = 99; for (const L of by.values()) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = path(g, L[i], L[j]); if (p) { let l = p.length * 3; for (let n = 1; n < p.length; n++) l += Math.abs(p[n][0] - p[n - 1][0]) + Math.abs(p[n][1] - p[n - 1][1]); if (l < len) { len = l; best = [L[i], L[j]]; } } }
  return best;
}
export const WALL = 99, LID = 32;
export function deal(kinds, R, f = {}) { // 每种都成双，保证开局有得消
  const n = COLS * ROWS - (f.walls || 0), bag = Array(f.walls || 0).fill(WALL); for (let i = 0; i < n / 2; i++) bag.push(kinds[i % kinds.length], kinds[i % kinds.length]);
  let g; do { g = shuffled(bag, R); const at = shuffled(g.map((k, i) => k < 16 ? i : -1).filter(i => i >= 0), R).slice(0, f.lids || 0); for (const i of at) g[i] += LID; } while (!findMove(g)); return g;
}
export const around = i => { const c = i % COLS, r = i / COLS | 0, o = []; if (c) o.push(i - 1); if (c < COLS - 1) o.push(i + 1); if (r) o.push(i - COLS); if (r < ROWS - 1) o.push(i + COLS); return o; };
export const done = g => !g.some(k => k >= 0 && k !== WALL);
// 洗牌：返回 from 数组，新的第 i 格来自旧的 from[i] 格。空格、蒸笼和砖不动
export function reshuffle(g, R) {
  const cells = g.map((k, i) => k >= 0 && k < 16 ? i : -1).filter(i => i >= 0), two = cells.find((c, i) => cells.some((d, j) => j > i && g[d] === g[c])); if (two === undefined) return null;
  const build = src => { const from = g.map((k, i) => k > 15 ? i : -1); cells.forEach((c, i) => from[c] = src[i]); return from; }, look = from => from.map(f => f < 0 ? -1 : g[f]);
  for (let n = 0; n < 60; n++) { const f = build(shuffled(cells, R)); if (findMove(look(f))) return f; }
  // 实在洗不出来（只剩几个且互相挡住）：直接把一对放到能连上的两格
  const pair = cells.filter(c => g[c] === g[two]).slice(0, 2), rest = shuffled(cells.filter(c => !pair.includes(c)), R), test = g.map(k => k < 0 ? -1 : k < 16 ? 0 : k);
  for (const a of cells) for (const b of cells) if (a < b && path(test, a, b)) { const f = g.map((k, i) => k > 15 ? i : -1); let n = 0; for (const c of cells) f[c] = c === a ? pair[0] : c === b ? pair[1] : rest[n++]; return f; }
  return null;
}
export const RULES = { still: '', down: '消掉后，上面的会掉下来', left: '消掉后，全都往左靠', split: '消掉后，左右两边散开', center: '消掉后，上下往中间挤' };
export const ruleOf = level => ['still', 'down', 'still', 'split', 'left', 'still', 'center', 'down', 'left', 'split'][(level - 1) % 10];
// 消掉之后按规矩挪位，返回同样格式的 from；没有变化返回 null
export function settle(g, rule) {
  if (rule === 'still') return null; const from = g.map(() => -1); let moved = false;
  const line = (cells, dst) => { const src = cells.filter(i => g[i] >= 0); src.forEach((s, n) => { from[dst[n]] = s; if (dst[n] !== s) moved = true; }); };
  const col = (c, a, b) => { const o = []; for (let r = a; r !== b; r += Math.sign(b - a)) o.push(r * COLS + c); return o; }, row = (r, a, b) => { const o = []; for (let c = a; c !== b; c += Math.sign(b - a)) o.push(r * COLS + c); return o; };
  if (rule === 'down') for (let c = 0; c < COLS; c++) { const L = col(c, ROWS - 1, -1); line(L, L); }
  if (rule === 'left') for (let r = 0; r < ROWS; r++) { const L = row(r, 0, COLS); line(L, L); }
  if (rule === 'split') for (let r = 0; r < ROWS; r++) { const h = COLS >> 1, A = row(r, 0, h + 1), B = row(r, COLS - 1, h); line(A, A); line(B, B); }
  if (rule === 'center') for (let c = 0; c < COLS; c++) { const h = ROWS >> 1, A = col(c, h - 1, -1), B = col(c, h, ROWS); line(A, A); line(B, B); }
  return moved ? from : null;
}
// 节奏：前 5 炉松；每 5 炉一个挑战（hard），挑战后面跟一个奖励（gift），其余是平常炉（norm）。消消乐也用这个节奏
export const kindOf = n => n % 5 === 0 ? 'hard' : n > 5 && n % 5 === 1 ? 'gift' : 'norm', TAG = { hard: '挑战', gift: '奖励', norm: '' };
export const timeFor = n => ({ hard: Math.max(60, Math.round(91 - n * 1.4)), gift: 90, norm: n < 5 ? 112 - n * 2 : Math.max(70, Math.round(96 - n * 1.3)) })[kindOf(n)];
export const gainFor = n => ({ hard: Math.max(.95, 1.4 - n * .03), gift: 1.8, norm: n < 5 ? 1.7 : Math.max(1.05, 1.5 - n * .025) })[kindOf(n)];
export const kindsFor = n => kindOf(n) === 'gift' ? 9 : n < 5 ? 11 : Math.min(16, 13 + (n / 4 | 0));
export const comboFor = n => (n < 5 || kindOf(n) === 'gift' ? 4 : 3.1); // 连击能等几秒
export function feats(n) { // 机关：第 3 炉蒸笼、第 4 炉饼干砖、第 7 炉快糊；平常炉最多两样，只有 15 起的挑战三样齐上；奖励炉没有
  const k = kindOf(n), c = n % 3; if (k === 'gift' || n < 3) return { lids: 0, walls: 0, fuse: 0 };
  const on = (first, skip) => k === 'hard' ? n > first && (n >= 15 || n === 5 || (n / 5 | 0) % 3 !== skip) : n === first || (n > 7 && c !== skip), up = k === 'hard' ? 2 : 0;
  return { lids: on(3, 0) ? Math.min(12, 4 + (n >> 2) + up) : 0, walls: on(4, 1) ? Math.min(8, 2 + (n >> 3) * 2) : 0, fuse: on(7, 2) ? Math.max(7, 13 - (n >> 2) - up / 2) : 0 };
}
export const slack = f => Math.max(0, Math.min(3, f - 1)); // 连输两次起放宽，最多三档
