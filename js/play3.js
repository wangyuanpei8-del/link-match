// 消消乐模式：把 rules3.js 的结算演出来。K 是主程序给的公用工具
import * as T from './rules3.js?v=2'; import { rng } from './rules.js?v=2'; import * as A from './audio.js?v=2'; import { th, intro } from './guide.js?v=2';
export function make3(K) {
  const { $, save, store, at, mk, cx, cz, btn, sheet, toast, shout, pop, vib, st } = K; let G; const g = () => G.g;
  const place = (o, i) => { o.tx = cx(i % T.C3); o.tz = cz(i / T.C3 | 0); };
  const item = (e, i) => { const o = mk(e.k, cx(i % T.C3), cz(i / T.C3 | 0)); o.sp = e.sp; o.lid = e.lid; o.wall = e.wall; return o; };
  const keep = () => { save.run3 = G && !G.over && !G.win ? { level: G.level, moves: G.moves, score: G.score, goals: G.goals, extra: G.extra, hints: G.hints, mixes: G.mixes, g: G.g.map(o => [o.k, o.sp || 0, o.lid ? 1 : 0, o.wall ? 1 : 0]) } : null; store(); };
  function begin(run) {
    const n = run?.level ?? save.lv3, L = T.level3(n, rng(n * 977 + 5)), D = T.deal3(L, Math.random); G = { mode: 'm3', level: n, L, make: D.mk, moves: L.moves, score: 0, goals: L.goals.map(x => [...x]), extra: 1, hints: 3, mixes: 1, over: false, win: false, busy: true, sel: null, idle: K.now() + 7, combo: 0, hot: 0 };
    if (run) Object.assign(G, { moves: run.moves, score: run.score, goals: run.goals, extra: run.extra, hints: run.hints, mixes: run.mixes }); const src = run ? run.g.map(([k, sp, lid, wall]) => ({ k, sp, lid, wall })) : D.g;
    K.enter(G, T.C3, T.R3); G.g = src.map(item); for (const [i, o] of G.g.entries()) { o.y = 5 + (i / T.C3 | 0) * .15; o.wait = K.now() + (T.R3 - (i / T.C3 | 0)) * .03 + Math.random() * .04; K.items().push(o); } for (let i = 0; i < 8; i++) at(.2 + i * .035, A.drop); at(.45, () => { G.busy = false; });
    $('#lv').textContent = `第 ${n} 关`; hud(); keep(); const fresh = ['m3', L.walls && 'walls3', L.lids && 'lids3'].filter(k => k && !save.seen[k]); if (fresh.length) { fresh.forEach(k => save.seen[k] = 1); store(); sheet(`<h2>${fresh[0] === 'm3' ? '消消乐' : '新花样'}</h2>${fresh[0] === 'm3' ? '<p>按住点心往旁边滑，三个一样的连成一排就消。步数用完前，收够上面要的点心。</p>' : ''}${intro(fresh.filter(k => k !== 'm3'))}${btn('resume', '开始')}${fresh[0] === 'm3' ? btn('guide3', '看详细玩法', 1) : ''}`); }
  }
  function hud() { $('#score').textContent = G.score; $('#nh').textContent = G.hints; $('#nm').textContent = G.mixes; $('#hint').classList.toggle('off', !G.hints); $('#mix').classList.toggle('off', !G.mixes); $('#moves b').textContent = G.moves; $('#moves').classList.toggle('low', G.moves <= 5);
    const h = G.goals.map(([k, n]) => `<span class="${n > 0 ? '' : 'ok'}">${th(k)}<b>${n > 0 ? n : '✓'}</b></span>`).join(''); if (G.html !== h) $('#goals').innerHTML = G.html = h; }
  const count = (k, n = 1) => { const q = G.goals.find(x => x[0] === k); if (q && q[1] > 0) q[1] = Math.max(0, q[1] - n); };
  const X = i => cx(i % T.C3), Z = i => cz(i / T.C3 | 0);
  function show(res, c) { // 演一批消除
    const t = K.now(), kill = new Map(res.gone.map(([i, o]) => [i, { o, d: .02 }])), wait = res.fx.some(f => f[0] === 'rain') ? .24 : 0; let lines = 0;
    for (const f of res.fx) { const [w, i] = f, ci = i % T.C3, ri = i / T.C3 | 0;
      if (w === 'row') { st().line([[cx(-.6), Z(i)], [cx(T.C3 - .4), Z(i)]], 0xff5a4d, t); kill.forEach((v, j) => { if ((j / T.C3 | 0) === ri) v.d = Math.max(v.d, Math.abs(j % T.C3 - ci) * .028); }); }
      if (w === 'col') { st().line([[X(i), cz(-.6)], [X(i), cz(T.R3 - .4)]], 0x58b7ff, t); kill.forEach((v, j) => { if (j % T.C3 === ci) v.d = Math.max(v.d, Math.abs((j / T.C3 | 0) - ri) * .028); }); }
      if (w === 'boom') st().flash(X(i), .35, Z(i), f[2] === 2 ? 4 : 2.6, 0xff9a2a, t + .03); if (w === 'all') st().flash(0, .4, 0, 8, 0xffc94a, t);
      if (w === 'rain') { st().flash(X(i), .4, Z(i), 2.2, 0xffffff, t); kill.forEach((v, j) => { if (v.o.k === f[2]) { v.d = wait; if (j !== i && lines++ < 12) st().line([[X(i), Z(i)], [X(j), Z(j)]], [0xff5a4d, 0xffc94a, 0x58b7ff, 0x8be05a][j % 4], t + (lines % 6) * .02); } }); } }
    if (res.fx.length) { A.boom(); vib([15, 25, 25]); } else vib(14);
    for (const [i] of res.made) { const v = kill.get(i); if (!v) continue; const m = res.made.find(q => q[0] === i)[1]; kill.delete(i); v.o.sp = m.sp; G.g[i] = v.o; count(v.o.k); v.o.vsy = 9; v.o.vyaw = 9; st().flash(X(i), .3, Z(i), 1.5, 0xffc94a, t); }
    let sx = 0, sz = 0, n = 0, fl = 0; const L = K.items(); for (const [i, { o, d }] of kill) { o.dieAt = t + .03 + d; o.up = 1; L.splice(L.indexOf(o), 1); K.dead().push(o); count(o.k); sx += X(i); sz += Z(i); n++; at(d + .05, () => { st().burst(o.x, o.z, o.sp === 4 ? 18 : o.k, kill.size > 14 ? 9 : 15, 1, K.now()); if (fl++ < 12) st().flash(o.x, .3, o.z, .8, 0xffc94a, K.now()); }); }
    for (const o of res.open) { count(16); o.vsy = 10; o.vy = 4; st().burst(o.x, o.z, 16, 12, .7, t); } for (const [i, o] of res.broke) { count(17); o.dieAt = t + .05; L.splice(L.indexOf(o), 1); K.dead().push(o); at(.06, () => st().burst(o.x, o.z, 17, 24, 1.1, K.now())); }
    const pt = (n * 30 + res.made.length * 90 + res.fx.length * 120 + res.broke.length * 60 + res.open.length * 60) * Math.min(6, c); G.score += pt; if (n) pop('+' + pt, st().project(sx / n, .5, sz / n), c * 2); A.match(Math.min(12, c * 2 - 1)); if (c === 3) shout('连环！'); if (c === 5) shout('停不下来！'); if (c >= 3) G.hot = t + 1.4; hud();
    at(wait + .19 + Math.min(.16, res.fx.length * .06), () => { const D = T.drop(G.g, () => { const e = G.make(), o = mk(e.k, 0, 0); o.sp = 0; return o; }); for (const [o, i] of D.fall) { place(o, i); o.wait = K.now() + (i % T.C3) * .006; } for (const [o, i, k] of D.fresh) { place(o, i); o.x = o.tx; o.z = cz(-1 - k * .9); o.s = 0; o.fresh = 1; o.sy = 1; o.wait = K.now() + k * .035; L.push(o); } if (D.fall.length || D.fresh.length) at(.17, A.drop); at(.27 + Math.min(.12, D.fresh.length * .012), () => { const r = T.step(G.g); r ? show(r, c + 1) : settled(); }); });
  }
  function settled() {
    G.busy = false; G.idle = K.now() + 6; if (G.win) return finish(); if (G.goals.every(q => q[1] <= 0)) return finale(); if (G.moves <= 0) return fail();
    if (!T.moves(G.g).length) { remix(); toast('没得换了，重新摆一盘'); } keep(); const q = G.next; G.next = null; if (q) { const a = G.g.indexOf(q[0]), b = G.g.indexOf(q[1]); if (a >= 0 && b >= 0 && T.near(a).includes(b)) turn(a, b); }
  }
  function turn(i, j) {
    if (G.over || G.win) return; const a = G.g[i], b = G.g[j]; unpick(); if (G.busy) { G.next = [a, b]; return; } G.idle = K.now() + 6; if (!T.canSwap(G.g, i, j)) { for (const o of [a, b]) if (o.lid || o.wall) o.shake = K.now() + .3; A.no(); K.dirty(); return; }
    G.busy = true; place(a, j); place(b, i); a.vy = 2; A.tap(); const r = T.swap(G.g, i, j); K.dirty(); if (!r) { at(.15, () => { place(a, i); place(b, j); A.no(); vib(8); K.dirty(); }); at(.28, () => { G.busy = false; const q = G.next; G.next = null; if (q) turn(G.g.indexOf(q[0]), G.g.indexOf(q[1])); }); return; }
    G.moves--; hud(); at(.12, () => show(r, 1));
  }
  const unpick = () => { if (G.sel) { G.sel.up = 0; G.sel = null; } };
  let from = null;
  function down(x, y) { from = null; if (G.over || G.win) return; const o = K.pick(x, y); if (!o) return; const i = G.g.indexOf(o); if (i < 0) return; K.dirty(); if (G.sel && G.sel !== o) { const s = G.g.indexOf(G.sel); if (T.near(s).includes(i)) return turn(s, i); } const same = G.sel === o; unpick(); if (same) return; if (o.lid || o.wall) { o.shake = K.now() + .25; A.no(); return; } G.sel = o; o.up = 1; o.vsy = 4; A.tap(); from = { o, x, y }; }
  function drag(x, y) { if (!from) return; const dx = x - from.x, dy = y - from.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 15) return; const i = G.g.indexOf(from.o); from = null; if (i < 0) return; const c = i % T.C3, r = i / T.C3 | 0, h = Math.abs(dx) > Math.abs(dy), c2 = c + (h ? Math.sign(dx) : 0), r2 = r + (h ? 0 : Math.sign(dy)); if (c2 < 0 || r2 < 0 || c2 >= T.C3 || r2 >= T.R3) return; turn(i, r2 * T.C3 + c2); }
  function remix() { if (!T.mix(G.g, Math.random)) { G.g.forEach(o => o.lid = 0); if (!T.mix(G.g, Math.random)) { G.g.forEach(o => { if (!o.wall) o.k = G.L.kinds[Math.random() * G.L.kinds.length | 0]; }); T.mix(G.g, Math.random); } } G.g.forEach((o, i) => { place(o, i); o.wait = K.now() + Math.random() * .1; o.vy = 4; }); A.plates(); K.dirty(); const r = T.runs(G.g).length && T.step(G.g); if (r) { G.busy = true; at(.35, () => show(r, 1)); } }
  function finale() { G.win = true; G.busy = true; unpick(); const n = Math.min(10, G.moves); G.score += G.moves * 300; G.moves = 0; shout('过关！'); hud(); keep(); if (!n) return at(.7, settled); const L = G.g.map((o, i) => !o.lid && !o.wall && !o.sp ? i : -1).filter(i => i >= 0), pick = []; while (pick.length < n && L.length) pick.push(L.splice(Math.random() * L.length | 0, 1)[0]); pick.forEach((i, q) => at(.35 + q * .06, () => { const o = G.g[i]; o.sp = 1 + (q & 1); o.vsy = 8; A.tap(); })); at(.65 + n * .06, () => show(T.fire(G.g, pick), 1)); }
  function finish() { G.over = true; const rec = G.score > (save.best3 || 0); if (rec) save.best3 = G.score; save.lv3 = Math.max(save.lv3, G.level + 1); keep(); K.party(); at(1, () => sheet(`<h2>第 ${G.level} 关，过了！</h2><div class="big">${G.score}</div>${rec ? '<div class="rec">新的最高分</div>' : ''}${btn('m3next', '下一关')}${btn('home', '回主页', 1)}`)); }
  function fail() { G.over = true; A.lose(); sheet(`<h2>步数用完了</h2><p>还差这些</p><div class="need">${G.goals.filter(q => q[1] > 0).map(([k, n]) => `<span>${th(k)}<b>${n}</b></span>`).join('')}</div>${G.extra ? btn('more3', '加 5 步，接着消') : ''}${btn('m3again', '重新来这关', G.extra)}${btn('home', '回主页', 1)}`); if (!G.extra) keep(); }
  const best = () => T.moves(G.g).reduce((a, b) => !a || b[2] > a[2] ? b : a, null), tip = s => { const m = best(); if (m) for (const i of [m[0], m[1]]) G.g[i].tip = K.now() + s; K.dirty(); };
  return { begin, down, drag, hud, keep, up: () => { from = null; },
    more() { G.extra = 0; G.moves = 5; G.over = false; hud(); keep(); }, hint() { if (G.hints && !G.busy && !G.over) { G.hints--; tip(1.8); A.tap(); hud(); keep(); } }, mix() { if (G.mixes && !G.busy && !G.over) { G.mixes--; unpick(); remix(); hud(); keep(); } },
    tick() { if (!G.busy && !G.over && !G.win && K.now() > G.idle) { G.idle = K.now() + 6; tip(1.1); } } };
}
