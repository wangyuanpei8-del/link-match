import { Stage, CELLZ } from './gl.js'; import { SWEETS } from './sweets.js'; import * as A from './audio.js';
import { COLS, ROWS, rng, shuffled, path, findMove, deal, reshuffle, settle, RULES, ruleOf, timeFor, kindsFor } from './rules.js';
const $ = s => document.querySelector(s), KEY = 'dianxin-v1', { min, max, abs, sin, exp, PI } = Math;
const save = Object.assign({ level: 1, best: 0, combo: 0, days: {}, eaten: Array(16).fill(0), sound: true, buzz: true, run: null }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
let st, scene = 'boot', now = 0, last = 0, dirty = true, paused = false, items = [], dead = [], events = [], G = null, W = 0, H = 0, hero = null, look = null;
const at = (dt, f) => events.push([now + dt, f]);
A.setOn(save.sound);

/* ---------- 震动：安卓直接震；iPhone 只有手指真的点到系统开关才会轻震，所以把一个透明开关铺在棋盘上 ---------- */
const buzzEl = $('#buzz'), iosSwitch = 'switch' in HTMLInputElement.prototype && navigator.maxTouchPoints > 0;
const vib = p => { if (save.buzz && navigator.vibrate) navigator.vibrate(p); };
function placeBuzz() { const use = iosSwitch && save.buzz && scene === 'play' && !paused; buzzEl.hidden = !use; if (!use) return; const r = rect(), w = buzzEl.offsetWidth || 51, h = buzzEl.offsetHeight || 31; buzzEl.style.transform = `translate(${r.x}px,${r.y}px) scale(${r.w / w},${r.h / h})`; }

/* ---------- 小物件的弹簧 ---------- */
const spring = (o, k, to, w, z, dt) => { const v = 'v' + k; let n = dt > .012 ? 2 : 1; dt /= n; while (n--) { o[v] = (o[v] || 0) + ((to - o[k]) * w * w - 2 * z * w * (o[v] || 0)) * dt; o[k] += o[v] * dt; } if (abs(o[k] - to) > .0015 || abs(o[v]) > .01) return true; o[k] = to; o[v] = 0; return false; };
const mk = (k, x, z) => ({ k, x, z, y: 0, tx: x, tz: z, s: 1, sy: 1, q: 0, glow: 0, yaw: 0, tilt: 0, ts: 1, up: 0, wait: 0, shake: 0 });
const cx = c => c - (COLS - 1) / 2, cz = r => (r - (ROWS - 1) / 2) * CELLZ;
const insets = () => { const s = getComputedStyle(document.documentElement); return [parseFloat(s.getPropertyValue('--st')) || 0, parseFloat(s.getPropertyValue('--sb')) || 0]; };
function rect() { const [t, b] = insets(), w = min(W, 560), x = (W - w) / 2; if (scene === 'play') return { x, y: t + 66, w, h: H - t - b - 66 - 84 }; if (scene === 'book') return look ? { x, y: t + H * .16, w, h: H * .5 } : { x: x + 6, y: t + 96, w: w - 12, h: H - t - b - 96 - 96 }; const a = $('h1').getBoundingClientRect().bottom + 10, b2 = $('#bests').getBoundingClientRect().top - 12; return { x: x + 10, y: a, w: w - 20, h: b2 - a }; }
function resize() { if (!st) return; const w = innerWidth, h = innerHeight; W = w; H = h; const r = rect(), d = min(3, devicePixelRatio || 1); scene === 'play' ? st.view(COLS, ROWS, r, W, H, d) : scene === 'book' ? look ? st.view(1, 1, r, W, H, d, .1) : st.view(4, 4, r, W, H, d, .1) : st.view(4, 3, r, W, H, d, .1); dirty = true; placeBuzz(); }

/* ---------- 一局 ---------- */
function begin(mode, run) {
  const day = today(), level = save.level, seed = mode === 'day' ? day * 7 + 3 : Math.random() * 2 ** 32; const R = rng(seed);
  G = run ? { ...run } : { mode, day, level, rule: mode === 'day' ? ['still', 'down', 'split', 'left', 'center'][day % 5] : ruleOf(level), full: mode === 'day' ? 120 : timeFor(level), score: 0, top: 0, hints: 3, mixes: 2, extra: 1, used: 0, grid: deal(shuffled(SWEETS.map((_, i) => i), R).slice(0, mode === 'day' ? 14 : kindsFor(level)), R) };
  if (!run) G.time = G.full; G.R = R; G.combo = 0; G.until = 0; G.sel = null; G.lock = 0; G.over = false; G.cells = []; items = []; dead = []; events = []; go('play');
  G.grid.forEach((k, i) => { if (k < 0) return; const c = i % COLS, r = i / COLS | 0, o = mk(k, cx(c), cz(r)); o.y = 5 + r * .15; o.ty = 3; o.wait = now + (ROWS - r) * .028 + abs(c - 3) * .018 + Math.random() * .03; G.cells[i] = o; items.push(o); });
  for (let i = 0; i < 9; i++) at(.2 + i * .035, A.drop);
  $('#lv').textContent = mode === 'day' ? '今日一盘' : `第 ${G.level} 炉`; hud(); if (RULES[G.rule]) at(.55, () => toast(RULES[G.rule])); keep();
}
const keep = () => { save.run = G && !G.over ? { mode: G.mode, day: G.day, level: G.level, rule: G.rule, full: G.full, time: G.time, score: G.score, top: G.top, hints: G.hints, mixes: G.mixes, extra: G.extra, used: G.used, grid: G.grid } : null; store(); };
let shown = -1; function hud() { if (shown !== G.score) { $('#score').textContent = shown = G.score; } $('#nh').textContent = G.hints; $('#nm').textContent = G.mixes; $('#hint').classList.toggle('off', !G.hints); $('#mix').classList.toggle('off', !G.mixes); bar(); }
let barAt = 0; const bar = () => { barAt = now; const f = max(0, min(1, G.time / G.full)); $('#fill').style.transform = `scaleX(${f.toFixed(4)})`; $('#bar').classList.toggle('low', G.time < 15); };
const idx = o => G.cells.indexOf(o);
function pick(px, py) { let b = null, m = 1e9; const cell = min(W, 560) / (COLS + .5); for (const o of items) { const p = st.project(o.tx, .16, o.tz), d = (p[0] - px) ** 2 + (p[1] - py) ** 2; if (d < m) { m = d; b = o; } } return m < (cell * .82) ** 2 ? b : null; }
const choose = o => { G.sel = o; if (o) { o.up = 1; o.vyaw = 7; o.vsy = 5; } }, unchoose = o => { if (o) o.up = 0; };
function press(px, py) {
  if (now < G.lock || G.over) return; const o = pick(px, py); if (!o) return; dirty = true; const s = G.sel;
  if (s === o) { unchoose(o); G.sel = null; A.drop(); return; }
  if (s && s.k === o.k) { const p = path(G.grid, idx(s), idx(o)); if (p) return eat(s, o, p); s.shake = o.shake = now + .3; unchoose(s); choose(o); A.no(); vib(8); return; }
  unchoose(s); choose(o); A.tap(); vib(10);
}
const WORDS = { 5: '好吃！', 10: '停不下来！', 15: '开炉啦！', 20: '神仙手速！', 25: '点心大师！', 30: '一口全包！' };
function eat(a, b, p) {
  const i = idx(a), j = idx(b); G.sel = null; G.combo = now < G.until ? G.combo + 1 : 1; const c = G.combo, win = 3.5 - min(1.3, c * .06); G.until = now + win; G.top = max(G.top, c);
  const pt = 100 + min(c - 1, 20) * 25; G.score += pt; G.time = min(G.full, G.time + 1.6 + min(1.4, c * .1)); save.eaten[a.k] += 2;
  const hot = c >= 15 ? 0xff5a4d : c >= 10 ? 0xff7a3a : c >= 5 ? 0xffa22e : 0xffc94a; st.line(p.map(([x, y]) => [cx(x), cz(y)]), hot, now);
  A.match(c); vib(c >= 5 && c % 5 === 0 ? [18, 30, 30] : 16);
  for (const o of [a, b]) { o.dieAt = now + .075; o.up = 1; items.splice(items.indexOf(o), 1); dead.push(o); at(.09, () => { st.burst(o.x, o.z, o.k, 20 + min(26, c * 2), 1 + min(.55, c * .03), now); st.flash(o.x, .3, o.z, .85 + min(.7, c * .045), hot, now); }); }
  G.grid[i] = G.grid[j] = -1; G.cells[i] = G.cells[j] = undefined;
  if (c > 1) { const e = $('#combo'); e.querySelector('b').textContent = c; e.classList.remove('on'); void e.offsetWidth; e.style.setProperty('--w', win + 's'); e.classList.add('on'); }
  const m = p.length >> 1, mid = st.project((cx(p[m - 1][0]) + cx(p[m][0])) / 2, .5, (cz(p[m - 1][1]) + cz(p[m][1])) / 2); pop('+' + pt, mid, c); if (WORDS[c]) { shout(WORDS[c]); st.flash(0, .4, 0, 4.5, hot, now + .06); }
  if (!items.length) return clearBoard();
  const f = settle(G.grid, G.rule); if (f) move(f, .13); if (!findMove(G.grid)) remix(true); hud(); keep();
}
function move(f, delay, hop) { const g = G.grid, C = G.cells; G.grid = f.map(i => i < 0 ? -1 : g[i]); G.cells = f.map(i => i < 0 ? undefined : C[i]); G.cells.forEach((o, i) => { if (!o) return; const x = cx(i % COLS), z = cz(i / COLS | 0); if (x === o.tx && z === o.tz) return; o.tx = x; o.tz = z; o.wait = max(o.wait, now + delay + (hop ? Math.random() * .1 : 0)); if (hop) at(delay + .02, () => { o.vy = 5 + Math.random() * 2; }); }); dirty = true; }
function remix(auto) { const f = reshuffle(G.grid, G.R); if (!f) return; if (G.sel) { unchoose(G.sel); G.sel = null; } move(f, auto ? .4 : .02, true); G.lock = now + (auto ? .55 : .2); G.until += .8; at(auto ? .4 : 0, A.plates); if (auto) toast('没得消了，重新摆一盘'); }
function clearBoard() {
  G.over = true; const bonus = Math.round(G.time) * 20; G.score += bonus; hud(); const rec = G.mode === 'day' ? G.score > (save.days[G.day] || 0) : G.score > save.best; if (G.mode === 'day') { if (rec) save.days[G.day] = G.score; } else { save.level = G.level + 1; if (rec) save.best = G.score; } save.combo = max(save.combo, G.top); keep();
  at(.25, () => { A.win(); vib([20, 40, 20, 40, 40]); }); for (let i = 0; i < 9; i++) at(.2 + i * .09, () => { const x = (Math.random() - .5) * 6, z = (Math.random() - .5) * 8; st.burst(x, z, Math.random() * 16 | 0, 34, 1.35, now); st.flash(x, .3, z, 1.6, 0xffc94a, now); });
  at(1.25, () => sheet(`<h2>${G.mode === 'day' ? '今日一盘，清空！' : `第 ${G.level} 炉，清空！`}</h2><div class="big">${G.score}</div>${rec ? '<div class="rec">新的最高分</div>' : ''}<ul><li>最高连击<b>${G.top}</b></li><li>剩余时间<b>${Math.round(G.time)} 秒</b></li><li>时间奖励<b>+${bonus}</b></li></ul>${G.mode === 'day' ? btn('day', '再打一次') : btn('next', '下一炉')}${btn('home', '回主页', 1)}`));
}
function timeUp() { G.over = true; A.lose(); const n = items.length / 2; sheet(`<h2>时间到</h2><p>还剩 ${n} 对没消完</p><div class="big">${G.score}</div>${G.extra ? btn('more', '加 40 秒，接着消') : ''}${btn(G.mode === 'day' ? 'day' : 'again', '重新来一盘', G.extra)}${btn('home', '回主页', 1)}`); save.combo = max(save.combo, G.top); const e = G.extra; if (!e) { G.over = true; keep(); } }
function hint() { if (!G.hints || G.over || now < G.lock) return; const m = findMove(G.grid); if (!m) return; G.hints--; if (G.sel) { unchoose(G.sel); G.sel = null; } for (const i of m) { const o = G.cells[i]; o.tip = now + 1.8; } A.tap(); hud(); keep(); dirty = true; }
function mixUp() { if (!G.mixes || G.over || now < G.lock) return; G.mixes--; remix(false); hud(); keep(); }

/* ---------- 界面 ---------- */
const btn = (a, t, ghost) => `<button data-a="${a}"${ghost ? ' class="ghost"' : ''}>${t}</button>`;
function sheet(h) { $('#card').innerHTML = h; $('#sheet').classList.add('on'); paused = true; placeBuzz(); }
const shut = () => { $('#sheet').classList.remove('on'); paused = false; placeBuzz(); };
let tt; function toast(s) { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 1700); }
const pops = Array.from({ length: 5 }, () => { const e = document.createElement('i'); e.className = 'pop'; document.body.append(e); return e; }); let pn = 0;
const anim = (e, k, o) => { e.getAnimations().forEach(a => a.cancel()); e.animate(k, o); };
function pop(s, [x, y], c) { const e = pops[pn++ % 5], z = 1 + min(.6, c * .04); x = max(40, min(W - 40, x)); e.textContent = s; anim(e, [{ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(.4)`, opacity: 0 }, { transform: `translate(${x}px,${y - 14}px) translate(-50%,-50%) scale(${z * 1.15})`, opacity: 1, offset: .2 }, { transform: `translate(${x}px,${y - 22}px) translate(-50%,-50%) scale(${z})`, opacity: 1, offset: .6 }, { transform: `translate(${x}px,${y - 46}px) translate(-50%,-50%) scale(${z * .9})`, opacity: 0 }], { duration: 720, easing: 'ease-out', fill: 'both' }); }
function shout(s) { const e = $('#shout'); e.textContent = s; anim(e, [{ transform: 'translate(-50%,-50%) scale(.3) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.12) rotate(-4deg)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: .72 }, { transform: 'translate(-50%,-62%) scale(1.04) rotate(-4deg)', opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'both' }); }
function go(s) { scene = s; look = null; document.body.className = s; shut(); $('#combo').classList.remove('on'); if (st) st.fever = 0; resize(); }
function home() {
  if (G && !G.over && scene === 'play') keep(); G = null; dead = []; events = []; items = [0, 4, 9, 1, 7, 10, 2, 11, 3, 13, 15, 5].map((k, i) => mk(k, i % 4 - 1.5, ((i / 4 | 0) - 1) * CELLZ)); go('home');
  if (save.run?.mode === 'day' && save.run.day !== today()) { save.run = null; store(); } const r = save.run, d = save.days[today()]; $('#play').innerHTML = r ? `接着玩<small>${r.mode === 'day' ? '今日一盘' : `第 ${r.level} 炉`}，还剩 ${r.grid.filter(k => k >= 0).length / 2} 对</small>` : `开始<small>第 ${save.level} 炉</small>`; $('#day small').textContent = d ? `最好 ${d}` : '还没打'; $('#bests').textContent = save.best ? `最高分 ${save.best}　最高连击 ${save.combo}` : '两个一样的，连线最多拐两次弯就能消';
}
function book() { G = null; dead = []; items = SWEETS.map((_, k) => mk(k, k % 4 - 1.5, ((k >> 2) - 1.5) * CELLZ)); go('book'); $('#name').textContent = '点心图鉴'; $('#ate').textContent = '点一个，拿起来看'; }
async function open(o) { if (look === 'wait') return; if (!hero) { look = 'wait'; $('#ate').textContent = '正在端上来…'; try { hero = st.meshes(await (await fetch('assets/hero.bin')).arrayBuffer(), 'hero', st.iItems); } catch { look = null; $('#ate').textContent = '网络不好，再点一次试试'; return; } if (scene !== 'book') return; } look = { ...mk(o.k, 0, 0), spin: .5, s: .6, sy: .6 }; $('#name').textContent = SWEETS[o.k].name; $('#ate').textContent = `吃掉过 ${save.eaten[o.k]} 个　左右拖动可以转`; A.tap(); resize(); }
const settings = () => sheet(`<h2>${scene === 'play' ? '歇一会儿' : '设置'}</h2>${scene === 'play' ? btn('resume', '接着玩') : ''}<label>声音<input type="checkbox" id="os" ${save.sound ? 'checked' : ''}></label><label>轻震<input type="checkbox" id="ob" ${save.buzz ? 'checked' : ''}></label><p class="sm">没有声音时，先看看手机是不是开了静音。${iosSwitch ? 'iPhone 的网页只允许很轻的震动，部分系统版本没有。' : ''}</p>${scene === 'play' ? btn(G.mode === 'day' ? 'day' : 'again', '重开这一盘', 1) + btn('home', '回主页', 1) : btn('resume', '好了')}`);
const ACT = { play: () => save.run ? begin(save.run.mode, save.run) : begin('level'), day: () => begin('day'), next: () => begin('level'), again: () => begin('level'), home, book, set: settings, resume: shut, hint, mix: mixUp, back: () => look ? book() : home(), more: () => { G.extra = 0; G.time = 40; G.full = max(40, G.full * .6); G.over = false; G.until = 0; shut(); hud(); keep(); } };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; A.start(); A.wake(); if (b.dataset.a !== 'hint' && b.dataset.a !== 'mix') A.tap(); ACT[b.dataset.a](); });
document.addEventListener('change', e => { if (e.target.id === 'os') { save.sound = e.target.checked; A.setOn(save.sound); store(); A.tap(); } if (e.target.id === 'ob') { save.buzz = e.target.checked; store(); vib(15); } });

/* ---------- 手指 ---------- */
let drag = null; const stage = $('#stage');
stage.addEventListener('pointerdown', e => { if (paused) return; if (scene === 'play') press(e.clientX, e.clientY); else if (scene === 'book') { if (look?.k >= 0) drag = e.clientX; else { const p = items.map(o => { const q = st.project(o.x, .2, o.z); return Math.hypot(q[0] - e.clientX, q[1] - e.clientY); }), m = min(...p); if (m < 60) open(items[p.indexOf(m)]); } } else if (scene === 'home') { const p = items.map(o => { const q = st.project(o.x, .2, o.z); return Math.hypot(q[0] - e.clientX, q[1] - e.clientY); }), m = min(...p); if (m < 60) { const o = items[p.indexOf(m)]; o.vy = 4.5; o.vsy = -6; A.tap(); dirty = true; } } });
addEventListener('pointermove', e => { if (drag !== null && look?.k >= 0) { const d = (e.clientX - drag) * .012; look.yaw += d; look.spin = max(-7, min(7, d * 45)); drag = e.clientX; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => drag = null);
for (const n of ['touchend', 'pointerup', 'keydown']) addEventListener(n, () => A.wake(), { passive: true });
for (const n of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (scene === 'play' && !paused && !G.over) { keep(); settings(); } } else { last = 0; dirty = true; A.wake(); } });
addEventListener('pagehide', () => { if (scene === 'play' && !G.over) keep(); }); addEventListener('resize', resize);

/* ---------- 每一帧 ---------- */
let nextHop = 0, tickAt = 0; const L = [];
function step(dt) {
  now += dt; for (let i = 0; i < events.length; i++) if (events[i][0] <= now) { const f = events[i][1]; events.splice(i--, 1); f(); dirty = true; }
  let mv = false;
  if (scene === 'play' && !G.over) { G.time -= dt; if (now - barAt > .25) bar(); if (G.time < 10 && now > tickAt) { tickAt = now + 1; A.tick(); } if (G.time <= 0) { G.time = 0; bar(); timeUp(); } if (G.combo && now > G.until) { G.combo = 0; $('#combo').classList.remove('on'); } }
  const fv = scene === 'play' && G.combo >= 10 && !G.over ? 1 : 0; if (abs(st.fever - fv) > .004) { st.fever += (fv - st.fever) * (1 - exp(-dt * 5)); mv = true; } else st.fever = fv;
  if (scene === 'home' && now > nextHop) { nextHop = now + .8; const o = items[Math.random() * items.length | 0]; o.vy = 3.6; o.vsy = -4; o.vyaw = 2.5; }
  for (const o of items) {
    if (now < o.wait) { mv = true; continue; } const tip = o.tip > now ? .5 + .5 * sin((o.tip - now) * 9) : 0; if (tip) mv = true;
    if (spring(o, 'x', o.tx, 21, .82, dt)) mv = true; if (spring(o, 'z', o.tz, 21, .82, dt)) mv = true;
    if (o.y > .5 && !o.up) { o.vy = (o.vy || 0) - 34 * dt; o.y += o.vy * dt; mv = true; if (o.y < .5) o.vy = max(o.vy, -7); } else { const w = o.y; if (spring(o, 'y', o.up * .2 + tip * .16, 26, .62, dt)) mv = true; if (o.y < 0) { o.y = 0; if (o.vy < -1.4) o.vsy = (o.vsy || 0) + o.vy * .8; o.vy = abs(o.vy) * .18; } }
    if (spring(o, 'sy', 1 + o.up * .06, 30, .36, dt)) mv = true; if (spring(o, 's', 1 + o.up * .1, 28, .5, dt)) mv = true; if (spring(o, 'yaw', 0, 20, .3, dt)) mv = true; if (spring(o, 'glow', max(o.up, tip), 26, 1, dt)) mv = true;
    if (o.shake > now) mv = true;
  }
  for (const o of dead) { mv = true; spring(o, 'y', .3, 26, .7, dt); o.glow = min(1, o.glow + dt * 16); const u = (now - o.dieAt) / .15; if (u > 0) { const k = u < .3 ? 1.1 + u * .7 : max(0, 1.31 * (1 - (u - .3) / .7)); o.s = k; o.sy = k * (u < .3 ? 1 - u * .6 : .82 + u * .4); o.ts = max(0, 1 - u * 1.05); } } if (dead.length) dead = dead.filter(o => now < o.dieAt + .16);
  if (look?.k >= 0) { mv = true; if (drag === null) { look.yaw += look.spin * dt; look.spin += (.5 - look.spin) * (1 - exp(-dt * 1.6)); } spring(look, 's', 1, 16, .55, dt); spring(look, 'sy', 1, 16, .4, dt); }
  return mv;
}
const view = o => { let x = o.x; if (o.shake > now) x += sin((o.shake - now) * 62) * .055 * ((o.shake - now) / .3); return { k: o.k, x, y: o.y, z: o.z, yaw: o.yaw, s: o.s, sy: o.s * o.sy, glow: max(0, o.glow), tilt: 0, ts: o.ts }; };
function frame(ms) {
  requestAnimationFrame(frame); const dt = last ? min(.05, (ms - last) / 1000) : .016; last = ms; if (document.hidden) return;
  const hold = paused && scene === 'play' && !G.over; if (hold && !dirty) return; const mv = step(hold ? 0 : dt); if (!(mv || dirty || st.busy(now))) return; const was = mv || st.busy(now); dirty = false;
  if (look?.k >= 0) st.draw([{ ...view(look), y: 0 }], now, hero, .45); else { L.length = 0; for (const o of items) L.push(view(o)); for (const o of dead) L.push(view(o)); st.draw(L, now); } if (was && !hold) dirty = true;
}
async function boot() {
  try {
    const img = new Image(); img.src = 'assets/shadow.png'; const [bin] = await Promise.all([fetch('assets/board.bin').then(r => { if (!r.ok) throw Error('load'); return r.arrayBuffer(); }), img.decode()]); st = new Stage($('#cv')); st.init(bin, img);
    $('#cv').addEventListener('webglcontextlost', e => { e.preventDefault(); if (scene === 'play' && G && !G.over) keep(); }); $('#cv').addEventListener('webglcontextrestored', () => location.reload());
    home(); requestAnimationFrame(frame); setTimeout(() => A.start(), 300); $('#load').classList.add('gone');
  } catch (e) { console.error(e); $('#load').innerHTML = e.message === 'no-webgl2' ? '这个浏览器画不了 3D，请用 Safari 或 Chrome 打开' : '没加载出来，<a href="">点这里重试</a>'; }
}
window.__t = { get G() { return G; }, get items() { return items; }, get scene() { return scene; }, save, xy: o => st.project(o.tx, .16, o.tz), findMove, step, frame, st: () => st };
boot();
