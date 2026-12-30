import { Stage, CELLZ } from './gl.js?v=5'; import { SWEETS } from './sweets.js?v=5'; import * as A from './audio.js?v=5';
import { COLS, ROWS, rng, shuffled, path, findMove, deal, reshuffle, settle, RULES, ruleOf, timeFor, kindsFor, gainFor, comboFor, kindOf, TAG, feats, slack, around, done, LID, WALL } from './rules.js?v=5'; import { make3 } from './play3.js?v=5'; import * as Stats from './stats.js?v=5'; import * as Guide from './guide.js?v=5';
const $ = s => document.querySelector(s), KEY = 'dianxin-v1', { min, max, abs, sin, exp, PI } = Math;
const save = Object.assign({ level: 1, best: 0, combo: 0, days: {}, eaten: Array(16).fill(0), sound: true, buzz: true, run: null, runDay: null, run3: null, lv3: 1, best3: 0, seen: {}, items: { fork: 2, hammer: 2 }, fail: 0, fail3: 0, news: 0 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
if (save.run?.mode === 'day') save.run = null; const old = save.level > 1 || save.lv3 > 1 || save.best > 0 || Object.keys(save.seen).length > 0; if (!old && !save.news) save.news = Guide.NEWS[0].v; const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
let nc = COLS, nr = ROWS, M3, st, scene = 'boot', now = 0, last = 0, dirty = true, paused = false, items = [], dead = [], events = [], G = null, W = 0, H = 0, hero = null, look = null;
const at = (dt, f) => events.push([now + dt, f]);
A.setOn(save.sound);

/* ---------- 震动：安卓直接震；iPhone 只有手指真的点到系统开关才会轻震，所以把一个透明开关铺在棋盘上 ---------- */
const buzzEl = $('#buzz'), iosSwitch = 'switch' in HTMLInputElement.prototype && navigator.maxTouchPoints > 0;
const vib = p => { if (save.buzz && navigator.vibrate) navigator.vibrate(p); };
function placeBuzz() { const use = iosSwitch && save.buzz && scene === 'play' && G?.mode !== 'm3' && !paused; buzzEl.hidden = !use; if (!use) return; const r = rect(), w = buzzEl.offsetWidth || 51, h = buzzEl.offsetHeight || 31; buzzEl.style.transform = `translate(${r.x}px,${r.y}px) scale(${r.w / w},${r.h / h})`; }

/* ---------- 小物件的弹簧 ---------- */
const spring = (o, k, to, w, z, dt) => { const v = 'v' + k; let n = dt > .012 ? 2 : 1; dt /= n; while (n--) { o[v] = (o[v] || 0) + ((to - o[k]) * w * w - 2 * z * w * (o[v] || 0)) * dt; o[k] += o[v] * dt; } if (abs(o[k] - to) > .0015 || abs(o[v]) > .01) return true; o[k] = to; o[v] = 0; return false; };
const mk = (k, x, z) => ({ k, x, z, y: 0, tx: x, tz: z, s: 1, sy: 1, q: 0, glow: 0, yaw: 0, tilt: 0, ts: 1, up: 0, wait: 0, shake: 0 });
const cx = c => c - (nc - 1) / 2, cz = r => (r - (nr - 1) / 2) * CELLZ;
const insets = () => { const s = getComputedStyle(document.documentElement); return [parseFloat(s.getPropertyValue('--st')) || 0, parseFloat(s.getPropertyValue('--sb')) || 0]; };
// 棋盘放在顶栏和底栏之间，直接量界面的实际位置，换什么屏幕都排满
const edge = (q, k) => $(q).getBoundingClientRect()[k];
function rect() { const [t, b] = insets(), w = min(W, 560), x = (W - w) / 2; if (scene === 'play') { const y = edge(G?.mode === 'm3' ? '#goals' : '#hud header', 'bottom') + 8; return { x, y, w, h: edge('#hud footer', 'top') - 12 - y }; } if (scene === 'book') return look ? { x, y: t + H * .16, w, h: H * .5 } : { x: x + 6, y: t + 70, w: w - 12, h: H - t - b - 70 - 80 }; const a = edge('h1', 'bottom') + 10; return { x: x + 10, y: a, w: w - 20, h: edge('.btns', 'top') - 14 - a }; }
function resize() { if (!st) return; const w = innerWidth, h = innerHeight; W = w; H = h; const r = rect(), d = min(3, devicePixelRatio || 1); scene === 'play' ? st.view(nc, nr, r, W, H, d) : scene === 'book' ? look ? st.view(1, 1, r, W, H, d, .1) : st.view(4, 4, r, W, H, d, .1) : st.view(4, 3, r, W, H, d, .1); dirty = true; placeBuzz(); }

/* ---------- 一局 ---------- */
const SHORT = { still: '', down: '会往下掉', left: '会往左靠', split: '会左右散开', center: '会往中间挤' };
function enter(g, c, r) { G = g; nc = c; nr = r; items = []; dead = []; events = []; go('play'); if (g.mode === 'm3') document.body.classList.add('m3'); resize(); }
function begin(mode, run) {
  const day = today(), level = save.level, seed = mode === 'day' ? day * 7 + 3 : Math.random() * 2 ** 32; const R = rng(seed), F = run ? run.feat || {} : feats(mode === 'day' ? [8, 9, 12, 13][day % 4] : level);
  const N = run ? { eat: 0, ...run, feat: F } : { mode, day, level, feat: F, rule: mode === 'day' ? ['still', 'down', 'split', 'left', 'center'][day % 5] : ruleOf(level), full: mode === 'day' ? 70 : timeFor(level), score: 0, top: 0, hints: level > 5 || mode === 'day' ? 2 : 3, mixes: level > 5 || mode === 'day' ? 1 : 2, extra: 1, used: 0, eat: 0, grid: deal(shuffled(SWEETS.slice(0, 16).map((_, i) => i), R).slice(0, mode === 'day' ? 15 : kindsFor(level)), R, F) };
  if (!run) { if (mode !== 'day') N.full += slack(save.fail) * 12; N.time = N.full; } if (run?.rs !== undefined) R.to(run.rs); N.R = R; N.kind = mode === 'day' ? 'norm' : kindOf(N.level); N.hot = 0; N.combo = 0; N.until = 0; N.sel = null; N.lock = 0; N.over = false; N.cells = []; N.fuse = []; enter(N, COLS, ROWS);
  G.grid.forEach((k, i) => { if (k < 0) return; const c = i % COLS, r = i / COLS | 0, o = mk(k % LID, cx(c), cz(r)); o.wall = k === WALL ? 1 : 0; o.lid = !o.wall && k >= LID ? 1 : 0; if (o.wall) o.k = 17; o.y = 5 + r * .15; o.wait = now + (ROWS - r) * .028 + abs(c - 3) * .018 + Math.random() * .03; G.cells[i] = o; items.push(o); });
  if (run?.fuses) for (const [i, n] of run.fuses) G.cells[i] && G.fuse.push({ o: G.cells[i], n }); else if (F.fuse && !run) light();
  for (let i = 0; i < 9; i++) at(.2 + i * .035, A.drop);
  $('#lv').textContent = mode === 'day' ? '今日一盘' : `第 ${G.level} 炉`; $('#lv').innerHTML += tag(G.kind); shown = -1; hud(); $('#rule').textContent = SHORT[G.rule]; if (G.failed) { keep(); at(.7, timeUp); return; } if (!run && G.kind === 'gift') at(.55, () => toast('奖励炉：连消 5 对就爆炉，放开了消')); else if (!run && G.kind === 'hard') at(.55, () => toast('挑战炉：打过必送一把叉子')); else if (!run && mode !== 'day' && slack(save.fail)) at(.55, () => toast(`这次多给 ${slack(save.fail) * 12} 秒`)); else if (RULES[G.rule]) at(.55, () => toast(RULES[G.rule])); keep();
  const fresh = ['link', F.lids && 'lids', F.walls && 'walls', F.fuse && 'fuse'].filter(k => k && !save.seen[k]); if (fresh.length) { fresh.forEach(k => save.seen[k] = 1); store(); const first = fresh[0] === 'link'; sheet(`<h2>${first ? '连连看' : '新机关'}</h2>${first ? '<p>点两个一样的点心，中间能连上线，拐弯不超过两次，就能消掉。连不上会扣 2 秒。</p>' : ''}${Guide.intro(fresh.filter(k => k !== 'link'))}${btn('resume', '开始')}${first ? btn('guide', '看详细玩法', 1) : ''}`); }
}
// 快糊的点心：随机挑一个能点的，头上挂倒数
function light() { const L = G.cells.filter(o => o && !o.lid && !o.wall && !G.fuse.some(f => f.o === o)); if (L.length < 6 || G.fuse.length > 2) return; G.fuse.push({ o: L[G.R() * L.length | 0], n: G.feat.fuse }); }
const badges = [...document.querySelectorAll('.fuse')]; let bl = '';
function drawFuse() { const L = scene === 'play' && G?.fuse && !G.over ? G.fuse : [], key = L.map(f => { const p = st.project(f.o.x - .34, f.o.y, f.o.z + .4); return `${p[0].toFixed(1)},${p[1].toFixed(1)},${f.n}`; }).join(';'); if (key === bl) return; bl = key; const P = key ? key.split(';') : []; badges.forEach((e, i) => { const v = P[i]?.split(','); e.hidden = !v; if (v) { e.style.transform = `translate(${v[0]}px,${v[1]}px) translate(-50%,-62%)`; const b = e.lastElementChild; if (b.textContent !== v[2]) b.textContent = v[2]; e.classList.toggle('hot', v[2] <= 3); } }); }
const keep = () => { if (G?.mode === 'm3') return M3.keep(); const v = G && (!G.over || G.failed) ? { rs: G.R.at(), failed: G.failed ? 1 : 0, mode: G.mode, day: G.day, level: G.level, feat: G.feat, rule: G.rule, full: G.full, time: G.time, score: G.score, top: G.top, hints: G.hints, mixes: G.mixes, extra: G.extra, used: G.used, eat: G.eat, grid: G.grid, fuses: G.fuse.map(f => [G.cells.indexOf(f.o), f.n]) } : null; if (G) save[G.mode === 'day' ? 'runDay' : 'run'] = v; store(); };
let shown = -1; function hud() { if (shown !== G.score) { $('#score').textContent = shown = G.score; } $('#nh').textContent = G.hints; $('#nm').textContent = G.mixes; $('#hint').classList.toggle('off', !G.hints); $('#mix').classList.toggle('off', !G.mixes); toolHud('fork', G.arm); bar(); }
function toolHud(k, on) { const n = save.items[k]; $('#nt').textContent = n; const e = $('#tool'); e.classList.toggle('off', !n); e.classList.toggle('arm', !!on); if (e.dataset.k !== k) { e.dataset.k = k; $('#ti').innerHTML = (k === 'fork' ? Guide.FORK + '叉子' : Guide.HAMMER + '锤子'); } }
const stars = n => `<div class="stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}" style="--d:${.15 + i * .18}s"><path d="M12 2.600l2.900 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/></svg>`).join('')}</div>`;
const award = (k, n, hard) => { const add = min(9 - save.items[k], (hard ? 1 : 0) + (n === 3 ? 1 : 0)); if (n < 3 && !hard) return `<p class="sm">拿满三颗星，送一把${k === 'fork' ? '叉子' : '锤子'}</p>`; if (add <= 0) return '<p class="sm">道具已经存满 9 个了</p>'; save.items[k] += add; at(1.9, A.gift); return `<div class="gift"><span class="ti">${k === 'fork' ? Guide.FORK : Guide.HAMMER}</span>${k === 'fork' ? '万能叉子' : '小锤子'} +${add}</div>`; };
function tool() { if (G.mode === 'm3') return M3.arm(); if (G.over) return; if (!save.items.fork) return toast('叉子用完了，拿三颗星就送'); G.arm = !G.arm; hud(); if (G.arm) toast('点两个一样的，连不上也能消'); }
let barAt = 0; const bar = () => { barAt = now; const f = max(0, min(1, G.time / G.full)); $('#fill').style.transform = `scaleX(${f.toFixed(4)})`; $('#bar').classList.toggle('low', G.time < 15); };
const idx = o => G.cells.indexOf(o);
function pick(px, py) { let b = null, m = 1e9; const cell = min(W, 560) / (COLS + .5); for (const o of items) { const p = st.project(o.tx, .16, o.tz), d = (p[0] - px) ** 2 + (p[1] - py) ** 2; if (d < m) { m = d; b = o; } } return m < (cell * .82) ** 2 ? b : null; }
const choose = o => { G.sel = o; if (o) { o.up = 1; o.vyaw = 7; o.vsy = 5; } }, unchoose = o => { if (o) o.up = 0; };
function press(px, py) {
  if (G.mode === 'm3') return M3.down(px, py); if (now < G.lock || G.over) return; const o = pick(px, py); if (!o) return; dirty = true; const s = G.sel; if (o.lid || o.wall) { o.shake = now + .25; A.no(); return; }
  if (s === o) { unchoose(o); G.sel = null; A.drop(); return; }
  if (s && s.k === o.k) { const i = idx(s), j = idx(o), p = path(G.grid, i, j); if (p) return eat(s, o, p); if (G.arm && save.items.fork) { G.arm = false; save.items.fork--; st.flash(s.x, .4, s.z, 1.9, 0xffffff, now); st.flash(o.x, .4, o.z, 1.9, 0xffffff, now); return eat(s, o, [[i % COLS, i / COLS | 0], [j % COLS, j / COLS | 0]]); } s.shake = o.shake = now + .3; unchoose(s); choose(o); A.no(); vib(8); G.time = max(.1, G.time - 2); bar(); pop('−2 秒', st.project(o.tx, .5, o.tz), 0); return; }
  unchoose(s); choose(o); A.tap(); vib(10);
}
const WORDS = { 5: '好吃！', 10: '停不下来！', 15: '开炉啦！', 20: '神仙手速！', 25: '点心大师！', 30: '一口全包！' };
function eat(a, b, p) {
  const i = idx(a), j = idx(b); G.sel = null; G.combo = now < G.until ? G.combo + 1 : 1; const c = G.combo, win = (G.mode === 'day' ? 3.1 : comboFor(G.level)) - min(1.2, c * .06), fire = c % (G.kind === 'gift' ? 5 : 10) === 0; if (fire) G.hot = now + 6; const hotNow = now < G.hot, hold = .055 + min(.035, c * .0025); G.until = now + win; G.top = max(G.top, c);
  const pt = (100 + min(c - 1, 20) * 25) * (hotNow ? 2 : 1); G.score += pt; G.time = min(G.full, G.time + gainFor(G.mode === 'day' ? 8 : G.level) + min(.6, c * .04)); save.eaten[a.k] += 2;
  const hot = c >= 15 ? 0xff5a4d : c >= 10 ? 0xff7a3a : c >= 5 ? 0xffa22e : 0xffc94a; st.line(p.map(([x, y]) => [cx(x), cz(y)]), hot, now);
  A.match(c, hotNow); kick(c % 5 === 0 ? 1 : .35 + min(.3, c * .02)); vib(c >= 5 && c % 5 === 0 ? [18, 30, 30] : 16);
  for (const o of [a, b]) { o.dieAt = now + hold; o.hit = now; o.up = 1; items.splice(items.indexOf(o), 1); dead.push(o); at(hold + .012, () => { shock(o.x, o.z, 1.25 + min(2.6, c * .16), 1 + min(.8, c * .06)); if (hotNow) sparks(o); st.burst(o.x, o.z, o.k, 20 + min(26, c * 2), 1 + min(.55, c * .03), now); st.flash(o.x, .3, o.z, .85 + min(.7, c * .045), hot, now); }); }
  G.grid[i] = G.grid[j] = -1; G.cells[i] = G.cells[j] = undefined;
  if (c > 1) { const e = $('#combo'); e.querySelector('b').textContent = c; e.classList.remove('on'); void e.offsetWidth; e.style.setProperty('--w', win + 's'); e.classList.add('on'); }
  const m = p.length >> 1, mid = st.project((cx(p[m - 1][0]) + cx(p[m][0])) / 2, .5, (cz(p[m - 1][1]) + cz(p[m][1])) / 2); pop('+' + pt, mid, c); if (fire) { heat(6); A.fever(); } if (fire || WORDS[c]) { shout(fire ? '爆炉！分数翻倍' : WORDS[c], fire); st.flash(0, .4, 0, 4.5, hot, now + .06); }
  let opened = 0; for (const n of [...around(i), ...around(j)]) if (G.grid[n] >= LID && G.grid[n] < WALL) { G.grid[n] -= LID; opened++; const o = G.cells[n]; at(.1, () => lift(o)); }
  if (G.feat.fuse) { G.eat++; G.fuse = G.fuse.filter(f => f.o !== a && f.o !== b); for (const f of G.fuse) f.n--; for (const f of G.fuse.filter(f => f.n <= 0)) { G.time = max(.1, G.time - 8); f.o.shake = now + .3; at(.12, () => { st.burst(f.o.x, f.o.z, 13, 40, 1.2, now); st.flash(f.o.x, .3, f.o.z, 1.8, 0xff5a2a, now); A.boom(); }); toast('糊锅了！扣 8 秒'); } G.fuse = G.fuse.filter(f => f.n > 0); if (G.eat % 6 === 0) light(); }
  if (done(G.grid)) return clearBoard();
  const f = settle(G.grid, G.rule); if (f) move(f, hold + .06); if (!findMove(G.grid)) remix(true); hud(); keep();
}
function move(f, delay, hop) { const g = G.grid, C = G.cells; G.grid = f.map(i => i < 0 ? -1 : g[i]); G.cells = f.map(i => i < 0 ? undefined : C[i]); G.cells.forEach((o, i) => { if (!o) return; const x = cx(i % COLS), z = cz(i / COLS | 0); if (x === o.tx && z === o.tz) return; o.tx = x; o.tz = z; o.wait = max(o.wait, now + delay + (hop ? Math.random() * .1 : 0)); if (hop) at(delay + .02, () => { o.vy = 5 + Math.random() * 2; }); }); dirty = true; }
const lift = o => { o.lid = 0; o.vsy = 9; o.vy = 4; st.burst(o.x, o.z, 16, 14, .7, now); A.drop(); };
function remix(auto) {
  let f = reshuffle(G.grid, G.R); if (!f && auto) { G.grid.forEach((k, i) => { if (k >= LID && k < WALL) { G.grid[i] -= LID; lift(G.cells[i]); } }); if (findMove(G.grid)) return; f = reshuffle(G.grid, G.R); }
  if (!f && auto) { breakWalls(); if (findMove(G.grid)) return; f = reshuffle(G.grid, G.R); } if (!f) return; if (G.sel) { unchoose(G.sel); G.sel = null; } move(f, auto ? .4 : .02, true); G.lock = now + (auto ? .55 : .2); G.until += .8; at(auto ? .4 : 0, A.plates); if (auto) toast('没得消了，重新摆一盘'); }
function breakWalls() { G.grid.forEach((k, i) => { if (k !== WALL) return; const o = G.cells[i]; G.grid[i] = -1; G.cells[i] = undefined; o.dieAt = now + .1; items.splice(items.indexOf(o), 1); dead.push(o); at(.12, () => st.burst(o.x, o.z, 17, 26, 1.1, now)); }); }
function party() { for (let i = 0; i < 3; i++) at(.35 + i * .35, () => st.rain(nc + 1, nr * CELLZ + 1, 90, now)); at(.25, () => { A.win(); vib([20, 40, 20, 40, 40]); }); for (let i = 0; i < 9; i++) at(.2 + i * .09, () => { const x = (Math.random() - .5) * 6, z = (Math.random() - .5) * 8; st.burst(x, z, Math.random() * 16 | 0, 34, 1.35, now); st.flash(x, .3, z, 1.6, 0xffc94a, now); }); }
function clearBoard() {
  breakWalls(); slowTo(.75); G.hot = 0; heat(0);
  G.over = true; const bonus = Math.round(G.time) * 20; G.score += bonus; hud(); const rec = G.mode === 'day' ? G.score > (save.days[G.day] || 0) : G.score > save.best; if (G.mode === 'day') { if (rec) save.days[G.day] = G.score; } else { save.level = G.level + 1; if (rec) save.best = G.score; } save.combo = max(save.combo, G.top); const f = G.time / G.full, sn = f >= .4 ? 3 : f >= .18 ? 2 : 1; if (G.mode !== 'day') save.fail = 0; const got = award('fork', sn, G.kind === 'hard'), nk = G.mode === 'day' ? '' : { hard: '挑战炉', gift: '奖励炉' }[kindOf(G.level + 1)] || ''; keep();
  party();
  at(1.25, () => sheet(`<h2>${G.mode === 'day' ? '今日一盘，清空！' : `第 ${G.level} 炉，清空！`}</h2>${stars(sn)}<div class="big">${G.score}</div>${rec ? '<div class="rec">新的最高分</div>' : ''}<ul><li>最高连击<b>${G.top}</b></li><li>剩 ${Math.round(G.time)} 秒，加分<b>+${bonus}</b></li></ul>${got}${G.mode === 'day' ? btn('again1', '再打一次') : btn('next', nk ? `下一炉<small>${nk}</small>` : '下一炉')}${btn('home', '回主页', 1)}`));
}
// 时间到。还能续时间的话，把“已经输了”也存下来，退出再进来看到的还是这一页，不能白捡一次重来
function timeUp() { G.over = true; G.arm = false; G.hot = 0; heat(0); const back = G.failed; G.failed = !!G.extra; if (!back) { if (!G.extra && G.mode !== 'day') save.fail++; A.lose(); } save.combo = max(save.combo, G.top); keep(); const n = G.grid.filter(k => k >= 0 && k !== WALL).length / 2; sheet(`<h2>时间到</h2><p>还剩 ${n} 对没消完</p><div class="big">${G.score}</div>${G.extra ? btn('more', '加 25 秒，接着消') : ''}${btn(G.mode === 'day' ? 'again1' : 'again', '重新来一盘', G.extra)}${btn('home', '回主页', 1)}`); }
/* ---------- 打击感：都只动画面，不拦点按 ---------- */
let slowEnd = 0, clock = 0; const K = { p: 0, vp: 0 }; const slowTo = s => { slowEnd = clock + s; }; // 慢动作按真实时间算
const kick = p => { K.vp += p * .9; dirty = true; }; // 镜头往里顶一下再弹回来
function shock(x, z, R, p) { for (const o of items) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d < .1 || d > R + .6 || o.wait > now) continue; const f = p * max(0, 1 - d / (R + .7)); at(d * .035, () => { o.vx = (o.vx || 0) + dx / d * f * 3.4; o.vz = (o.vz || 0) + dz / d * f * 3.4; if (o.y < .3) o.vy = (o.vy || 0) + f * 2.6; o.vsy = (o.vsy || 0) - f * 4; }); } }
const sparks = o => { for (const k of [13, 9]) st.burst(o.x, o.z, k, 12, 1.7, now); };
function heat(s) { const e = $('#hot'); e.classList.remove('on'); document.body.classList.toggle('fire', !!s); if (s) { void e.offsetWidth; e.classList.add('on'); } }
function hint() { if (G.mode === 'm3') return M3.hint(); if (!G.hints || G.over || now < G.lock) return; const m = findMove(G.grid); if (!m) return; G.hints--; if (G.sel) { unchoose(G.sel); G.sel = null; } for (const i of m) { const o = G.cells[i]; o.tip = now + 1.8; } A.tap(); hud(); keep(); dirty = true; }
function mixUp() { if (G.mode === 'm3') return M3.mix(); if (!G.mixes || G.over || now < G.lock) return; G.mixes--; remix(false); hud(); keep(); }

/* ---------- 界面 ---------- */
const guide = tab => { const back = paused && scene === 'play'; sheet(`<div class="tabs"><button data-a="guide" class="${tab ? '' : 'on'}">连连看</button><button data-a="guide3" class="${tab ? 'on' : ''}">消消乐</button></div><div class="doc">${tab ? Guide.match3() : Guide.link()}</div>${btn('resume', back ? '接着玩' : '知道了')}`); };
const btn = (a, t, ghost) => `<button data-a="${a}"${ghost ? ' class="ghost"' : ''}>${t}</button>`;
function sheet(h) { events = events.filter(e => scene === 'play'); $('#card').innerHTML = h; $('#sheet').classList.add('on'); document.body.classList.add('halt'); paused = true; placeBuzz(); }
const shut = () => { $('#sheet').classList.remove('on'); document.body.classList.remove('halt'); paused = false; placeBuzz(); };
let tt; function toast(s) { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 1700); }
const pops = Array.from({ length: 5 }, () => { const e = document.createElement('i'); e.className = 'pop'; document.body.append(e); return e; }); let pn = 0;
const anim = (e, k, o) => { e.getAnimations().forEach(a => a.cancel()); e.animate(k, o); };
function pop(s, [x, y], c) { const e = pops[pn++ % 5], z = 1 + min(.6, c * .04); x = max(40, min(W - 40, x)); e.textContent = s; anim(e, [{ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(.4)`, opacity: 0 }, { transform: `translate(${x}px,${y - 14}px) translate(-50%,-50%) scale(${z * 1.15})`, opacity: 1, offset: .2 }, { transform: `translate(${x}px,${y - 22}px) translate(-50%,-50%) scale(${z})`, opacity: 1, offset: .6 }, { transform: `translate(${x}px,${y - 46}px) translate(-50%,-50%) scale(${z * .9})`, opacity: 0 }], { duration: 720, easing: 'ease-out', fill: 'both' }); }
function shout(s, two) { const e = $('#shout'); if (two) e.innerHTML = s.replace('！', '！<small>') + '</small>'; else e.textContent = s; anim(e, [{ transform: 'translate(-50%,-50%) scale(.3) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.12) rotate(-4deg)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: .72 }, { transform: 'translate(-50%,-62%) scale(1.04) rotate(-4deg)', opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'both' }); }
function go(s) { scene = s; $('#toast').classList.remove('on'); if (s !== 'play') { nc = 4; nr = 3; } look = null; document.body.className = s; shut(); $('#combo').classList.remove('on'); heat(0); slowEnd = 0; if (st) st.fever = 0; resize(); }
function home() {
  if (G && !G.over && scene === 'play') keep(); G = null; dead = []; events = []; drawFuse(); items = [0, 4, 9, 1, 7, 10, 2, 11, 3, 13, 15, 5].map((k, i) => mk(k, i % 4 - 1.5, ((i / 4 | 0) - 1) * CELLZ));
  if (save.runDay && save.runDay.day !== today()) { save.runDay = null; store(); } const r = save.run, q = save.run3, d = save.days[today()], left = x => x.grid.filter(k => k >= 0 && k !== WALL).length / 2;
  $('#play').innerHTML = `连连看<small>${r ? r.failed ? `第 ${r.level} 炉，时间到了` : `接着第 ${r.level} 炉，还剩 ${left(r)} 对` : `第 ${save.level} 炉${tail(save.level)}`}</small>`; $('#m3').innerHTML = `消消乐<small>${q ? q.failed ? `第 ${q.level} 关，步数用完了` : `接着第 ${q.level} 关，还剩 ${q.moves} 步` : `第 ${save.lv3} 关${tail(save.lv3)}`}</small>`; $('#day small').textContent = save.runDay?.failed ? '时间到了' : save.runDay ? `还剩 ${left(save.runDay)} 对` : d ? `最好 ${d}` : '还没打'; go('home');
}
function book() { G = null; dead = []; items = SWEETS.slice(0, 16).map((_, k) => mk(k, k % 4 - 1.5, ((k >> 2) - 1.5) * CELLZ)); go('book'); $('#name').textContent = '点心图鉴'; $('#ate').textContent = '点一个，拿起来看'; }
const kept = []; async function open(o) { if (look === 'wait') return; if (hero?.k !== o.k) { look = 'wait'; $('#ate').textContent = '正在端上来…'; try { const r = await fetch(`assets/hero/${SWEETS[o.k].id}.bin?v=5`); if (!r.ok) throw 0; const m = kept[o.k] || (kept[o.k] = st.one(await r.arrayBuffer(), o.k, st.iItems)); hero = { k: o.k, m }; } catch { look = null; $('#ate').textContent = '网络不好，再点一次试试'; return; } if (scene !== 'book') return; } look = { ...mk(o.k, 0, 0), spin: .5, s: .6, sy: .6 }; $('#name').textContent = SWEETS[o.k].name; $('#ate').textContent = `吃掉过 ${save.eaten[o.k]} 个　左右拖动可以转`; A.tap(); resize(); }
const tail = n => TAG[kindOf(n)] && ` · ${TAG[kindOf(n)]}`, tag = k => TAG[k] ? `<i class="tag t-${k}">${TAG[k]}</i>` : '';
const settings = () => sheet(`<h2>${scene === 'play' ? '歇一会儿' : '设置'}</h2>${scene === 'play' ? btn('resume', '接着玩') : ''}<label>声音<input type="checkbox" id="os" ${save.sound ? 'checked' : ''}></label><label>轻震<input type="checkbox" id="ob" ${save.buzz ? 'checked' : ''}></label><p class="sm">没有声音时，先看看手机是不是开了静音。${iosSwitch ? 'iPhone 的网页只允许很轻的震动，部分系统版本没有。' : ''}</p>${scene === 'play' ? btn(G.mode === 'day' ? 'again1' : G.mode === 'm3' ? 'm3again' : 'again', '重开这一盘', 1) + btn(G.mode === 'm3' ? 'guide3' : 'guide', '玩法说明', 1) + btn('home', '回主页', 1) : btn('news', '更新公告', 1) + btn('resume', '好了')}`);
const news = () => { const L = Guide.NEWS.filter(n => n.v > save.news); save.news = Guide.NEWS[0].v; store(); sheet(Guide.news(L.length ? L : Guide.NEWS.slice(0, 1)) + btn('resume', '知道了')); };
const ACT = { play: () => begin('level', save.run), day: () => begin('day', save.runDay), again1: () => begin('day'), m3: () => M3.begin(save.run3), m3next: () => M3.begin(), m3again: () => { if (!G.over || G.failed) M3.lose(); save.run3 = null; M3.begin(); }, more3: () => { shut(); M3.more(); }, guide: () => guide(0), guide3: () => guide(1), next: () => begin('level'), again: () => { if (G.failed || (!G.over && G.time < G.full * .5)) save.fail++; begin('level'); }, home, book, news, tool, set: settings, resume: shut, hint, mix: mixUp, back: () => look ? book() : home(), more: () => { G.extra = 0; G.failed = false; G.time = min(25, G.full); G.over = false; G.until = 0; shut(); hud(); keep(); } };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; A.start(); if (b.dataset.a !== 'hint' && b.dataset.a !== 'mix') A.tap(); ACT[b.dataset.a](); });
document.addEventListener('change', e => { if (e.target.id === 'os') { save.sound = e.target.checked; A.setOn(save.sound); store(); A.tap(); } if (e.target.id === 'ob') { save.buzz = e.target.checked; store(); vib(15); } });

/* ---------- 手指 ---------- */
let drag = null; const stage = $('#stage');
stage.addEventListener('pointerdown', e => { if (paused) return; if (scene === 'play') press(e.clientX, e.clientY); else if (scene === 'book') { if (look?.k >= 0) drag = e.clientX; else { const p = items.map(o => { const q = st.project(o.x, .2, o.z); return Math.hypot(q[0] - e.clientX, q[1] - e.clientY); }), m = min(...p); if (m < 60) open(items[p.indexOf(m)]); } } else if (scene === 'home') { const p = items.map(o => { const q = st.project(o.x, .2, o.z); return Math.hypot(q[0] - e.clientX, q[1] - e.clientY); }), m = min(...p); if (m < 60) { const o = items[p.indexOf(m)]; o.vy = 4.5; o.vsy = -6; A.tap(); dirty = true; } } });
addEventListener('pointermove', e => { if (scene === 'play' && !paused && G?.mode === 'm3') return M3.drag(e.clientX, e.clientY); if (drag !== null && look?.k >= 0) { const d = (e.clientX - drag) * .012; look.yaw += d; look.spin = max(-7, min(7, d * 45)); drag = e.clientX; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; M3?.up(); });
for (const n of ['touchend', 'pointerup', 'keydown']) addEventListener(n, () => A.start(), { passive: true });
for (const n of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => { if (!e.target.closest?.('.doc')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { A.away(document.hidden); if (document.hidden) { if (scene === 'play' && !paused && !G.over) { keep(); settings(); } } else { last = 0; dirty = true; } });
addEventListener('pageshow', () => A.away(false));
addEventListener('pagehide', () => { if (scene === 'play' && !G.over) keep(); }); addEventListener('resize', resize);

/* ---------- 每一帧 ---------- */
let nextHop = 0, tickAt = 0; const L = [];
function step(dt) {
  now += dt; for (let i = 0; i < events.length; i++) if (events[i][0] <= now) { const f = events[i][1]; events.splice(i--, 1); f(); dirty = true; }
  let mv = false;
  if (scene === 'play' && G.mode === 'm3') M3.tick(); else if (scene === 'play' && !G.over) { G.time -= dt; if (now - barAt > .25) bar(); if (G.time < 10 && now > tickAt) { tickAt = now + 1; A.tick(); } if (G.time <= 0) { G.time = 0; bar(); timeUp(); } if (G.combo && now > G.until) { G.combo = 0; $('#combo').classList.remove('on'); } }
  if (scene === 'play' && G.hot && now >= G.hot) { G.hot = 0; heat(0); }
  const fv = scene === 'play' && !G.over && now < G.hot ? 1 : 0; if (abs(st.fever - fv) > .004) { st.fever += (fv - st.fever) * (1 - exp(-dt * 5)); mv = true; } else st.fever = fv;
  if (scene === 'home' && now > nextHop) { nextHop = now + .8; const o = items[Math.random() * items.length | 0]; o.vy = 3.6; o.vsy = -4; o.vyaw = 2.5; }
  for (const o of items) {
    if (now < o.wait) { mv = true; continue; } const tip = o.tip > now ? .5 + .5 * sin((o.tip - now) * 9) : 0; if (tip) mv = true;
    if (spring(o, 'x', o.tx, 21, .82, dt)) mv = true; if (spring(o, 'z', o.tz, 21, .82, dt)) mv = true;
    if (o.y > .5 && !o.up) { o.vy = (o.vy || 0) - 34 * dt; o.y += o.vy * dt; mv = true; if (o.y < .5) o.vy = max(o.vy, -7); } else { const w = o.y; if (spring(o, 'y', o.up * .2 + tip * .16, 26, .62, dt)) mv = true; if (o.y < 0) { o.y = 0; if (o.vy < -1.4) o.vsy = (o.vsy || 0) + o.vy * .8; o.vy = abs(o.vy) * .18; } }
    if (spring(o, 'sy', 1 + o.up * .06, 30, .36, dt)) mv = true; if (spring(o, 's', 1 + o.up * .1, 28, .5, dt)) mv = true; if (spring(o, 'yaw', 0, 20, .3, dt)) mv = true; if (spring(o, 'glow', max(o.up, tip), 26, 1, dt)) mv = true;
    if (o.shake > now) mv = true;
  }
  for (const o of dead) { mv = true; spring(o, 'y', .3, 26, .7, dt); o.glow = min(1, o.glow + dt * 30); const u = (now - o.dieAt) / .15; if (u <= 0 && o.hit) { o.s = 1.17; o.sy = .9; } if (u > 0) { const k = u < .3 ? 1.1 + u * .7 : max(0, 1.31 * (1 - (u - .3) / .7)); o.s = k; o.sy = k * (u < .3 ? 1 - u * .6 : .82 + u * .4); o.ts = max(0, 1 - u * 1.05); } } if (dead.length) dead = dead.filter(o => now < o.dieAt + .16);
  if (look?.k >= 0) { mv = true; if (drag === null) { look.yaw += look.spin * dt; look.spin += (.5 - look.spin) * (1 - exp(-dt * 1.6)); } spring(look, 's', 1, 16, .55, dt); spring(look, 'sy', 1, 16, .4, dt); }
  return mv;
}
const view = o => { let x = o.x; if (o.shake > now) x += sin((o.shake - now) * 62) * .055 * ((o.shake - now) / .3); return { k: o.wall ? 17 : o.lid ? 16 : o.sp === 4 ? 18 : o.k, sp: o.wall || o.lid || o.sp === 4 ? 0 : o.sp, x, y: o.y, z: o.z, yaw: o.yaw, s: o.s, sy: o.s * o.sy, glow: max(0, o.glow), tilt: 0, ts: o.fresh && o.s < .97 ? o.s : o.ts }; };
function frame(ms) {
  // 时间按真实流逝走：手机再慢，倒计时也不会变慢。一帧太长就拆成几小步，弹簧才稳；单帧最多补 1 秒，免得系统卡住时一下扣光
  requestAnimationFrame(frame); let rest = last ? min(1, (ms - last) / 1000) : .016; last = ms; if (document.hidden) return;
  const hold = paused && scene === 'play' && !G.over; if (hold && !dirty) return; let mv = false; if (hold) mv = step(0); else while (rest > 1e-4) { const d = min(.05, rest); rest -= d; clock += d; mv = step(d * (clock < slowEnd ? .28 : 1)) || mv; if (paused && scene === 'play' && !G.over) break; }
  if (abs(K.p) + abs(K.vp) > .0008) { spring(K, 'p', 0, 34, .5, min(.05, clock - (frame.c || 0))); mv = true; } else K.p = K.vp = 0; frame.c = clock; st.kz = 1 + K.p; st.ky = -K.p * .25;
  if (!(mv || dirty || st.busy(now))) return; const was = mv || st.busy(now); dirty = false;
  if (look?.k >= 0) st.draw([{ ...view(look), y: 0 }], now, hero.m, .45); else { L.length = 0; for (const o of items) L.push(view(o)); for (const o of dead) L.push(view(o)); st.draw(L, now); drawFuse(); } if (was && !hold) dirty = true;
}
async function boot() {
  try {
    const img = new Image(); img.src = 'assets/shadow.png?v=5'; const [bin] = await Promise.all([fetch('assets/board.bin?v=5').then(r => { if (!r.ok) throw Error('load'); return r.arrayBuffer(); }), img.decode()]); st = new Stage($('#cv')); st.init(bin, img); M3 = make3({ slack, kindOf, tag, kick, shock, slowTo, heat, stars, award, toolHud, $, save, store, at, mk, cx, cz, btn, sheet, toast, shout, pop, vib, pick, enter, party, now: () => now, st: () => st, items: () => items, dead: () => dead, dirty: () => { dirty = true; } });
    $('#cv').addEventListener('webglcontextlost', e => { e.preventDefault(); if (scene === 'play' && G && !G.over) keep(); }); $('#cv').addEventListener('webglcontextrestored', () => location.reload());
    home(); st.warm(items.map(view)); requestAnimationFrame(frame); setTimeout(() => A.start(), 300); $('#load').classList.add('gone'); Stats.begin(toast); if (save.news < Guide.NEWS[0].v) news(); store();
  } catch (e) { console.error(e); $('#load').innerHTML = e.message === 'no-webgl2' ? Guide.no3d(/iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'pc') : '没加载出来，<a href="">点这里重试</a>'; }
}
window.__t = { get G() { return G; }, get items() { return items; }, get scene() { return scene; }, get paused() { return paused; }, A, save, xy: o => st.project(o.tx, .16, o.tz), findMove, step, frame, st: () => st };
boot();
