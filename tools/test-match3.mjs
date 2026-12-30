// 消消乐自测加难度试打：随手乱换、每步挑最大的、每步挑对目标最有用的，三种机器人各打一批
import { rng } from '../js/rules.js'; import * as T from '../js/rules3.js'; import assert from 'node:assert';
function play(n, seed, bot) {
  const R = rng(seed), L = T.level3(n, R), { g, mk } = T.deal3(L, R), left = new Map(L.goals); let mv = L.moves, c = 0;
  const eat = (s, l = left) => { s.gone.forEach(([, o]) => l.has(o.k) && l.set(o.k, l.get(o.k) - 1)); s.broke.forEach(() => l.has(17) && l.set(17, l.get(17) - 1)); s.open.forEach(() => l.has(16) && l.set(16, l.get(16) - 1)); };
  while (mv > 0 && [...left.values()].some(v => v > 0)) {
    let M = T.moves(g); if (!M.length) { if (!T.mix(g, R)) { g.forEach(o => { o.lid = 0; }); T.mix(g, R); } M = T.moves(g); if (!M.length) return [0, c]; }
    let m = M[R() * M.length | 0]; if (bot === 1) m = M.reduce((a, b) => b[2] > a[2] ? b : a); if (bot === 2) { let bs = -1; for (const q of M) { const h = g.map(o => ({ ...o })), l = new Map(left), s = T.swap(h, q[0], q[1]); eat(s, l); let v = s.made.length * 1.6 + s.gone.length * .1; for (const [k, x] of left) if (x > 0) v += Math.min(x, x - l.get(k)); if (v > bs) { bs = v; m = q; } } }
    mv--; let s = T.swap(g, m[0], m[1]); assert(s); while (s) { eat(s); T.drop(g, mk); assert.equal(g.length, T.N3); assert(g.every(Boolean)); c++; s = T.step(g); assert(c < 5000); } if (R() < .02) T.mix(g, R);
  } return [[...left.values()].every(v => v <= 0) ? 1 : 0, c];
}
const N = +process.argv[2] || 60; console.log('关   步数 目标                     乱换  挑大的  盯目标'); for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 20, 23, 25, 30, 35, 40, 45]) { const L = T.level3(n, rng(n * 77)), w = [0, 1, 2].map(b => { let s = 0; for (let i = 0; i < N; i++) s += play(n, i * 131 + n, b)[0]; return (s / N * 100 | 0) + '%'; }); console.log(String(n).padEnd(5), L.moves, L.goals.map(g => g.join('×')).join(' ').padEnd(26), w.join('   ')); }
