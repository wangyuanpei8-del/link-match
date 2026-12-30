// 声音全部现场合成，开局前先录进缓冲区，玩的时候只管播放，不占主线程
let ctx, out, B = {}, on = true, stuck = false, probing = false, baked = 0;
const synth = (sec, f) => { const sr = ctx.sampleRate, n = sec * sr | 0, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); f(d, sr, n); const e = Math.min(n, sr * .012 | 0); for (let i = 0; i < e; i++) d[n - 1 - i] *= i / e; return b; };
const tone = (d, sr, f, t0, a, decay, bend = 0) => { let p = 0; for (let i = t0 * sr | 0; i < d.length; i++) { const t = i / sr - t0; p += 2 * Math.PI * f * (1 + bend * Math.exp(-t * 60)) / sr; d[i] += Math.sin(p) * a * Math.exp(-t / decay) * Math.min(1, t * 900); } };
// 一粒糖碎开：很短的高频小音，叠一把就是脆脆的碎裂声，不用白噪声
const grains = (d, sr, n, t0, span, lo, hi, a) => { for (let i = 0; i < n; i++) { const u = Math.random(); tone(d, sr, lo + (hi - lo) * Math.random(), t0 + u * u * span, a * (1 - u * .7) * (.4 + .6 * Math.random()), .004 + .012 * Math.random()); } };
const JOBS = [
  () => { B.tap = synth(.13, (d, sr) => { tone(d, sr, 620, 0, .5, .018, .5); tone(d, sr, 2350, 0, .16, .03); tone(d, sr, 3890, 0, .07, .018); }); },
  () => { B.drop = synth(.1, (d, sr) => { tone(d, sr, 420, 0, .32, .02, .4); tone(d, sr, 1700, 0, .07, .02); }); },
  () => { B.no = synth(.2, (d, sr) => { tone(d, sr, 190, 0, .5, .035, .3); tone(d, sr, 170, .075, .45, .04, .3); }); },
  () => { B.bell = synth(1.1, (d, sr) => { const f = 523.25; tone(d, sr, f, 0, .46, .26); tone(d, sr, f * 2, 0, .16, .2); tone(d, sr, f * 3.93, 0, .15, .06); tone(d, sr, f * 9.2, 0, .05, .02); }); },
  () => { for (let k = 0; k < 3; k++) B['crunch' + k] = synth(.24, (d, sr) => { tone(d, sr, 150, 0, .55, .03, .9); grains(d, sr, 46, .002, .15, 1800, 6800, .15); }); },
  () => { B.boom = synth(.5, (d, sr) => { tone(d, sr, 78, 0, .85, .11, 1.3); grains(d, sr, 90, 0, .3, 1500, 7500, .11); }); },
  () => { B.plates = synth(.75, (d, sr) => { for (let i = 0; i < 22; i++) tone(d, sr, 900 + 1700 * Math.random(), i * .026, .12, .03); }); },
  () => { B.win = synth(1.9, (d, sr) => [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => { const f = 523.25 * 2 ** (s / 12), t = i * .085; tone(d, sr, f, t, .24, .4); tone(d, sr, f * 2, t, .07, .25); tone(d, sr, f * 3.93, t, .05, .05); })); },
  () => { B.lose = synth(1, (d, sr) => [7, 4, 0].forEach((s, i) => tone(d, sr, 392 * 2 ** (s / 12), i * .16, .28, .22))); },
  () => { B.tick = synth(.07, (d, sr) => tone(d, sr, 1250, 0, .22, .012)); },
];
/* 切到别的应用再回来，iOS 会把声音打断，有时状态写着在播、其实时间已经不走了。
   所以每次回来和每次点按都查一遍：能恢复就恢复，恢复不了就在下一次点按时整个重建（录好的声音可以接着用）。 */
export function start() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A || document.hidden) return;
  if (ctx && (ctx.state === 'closed' || stuck)) { const old = ctx; ctx = null; try { old.close()?.catch?.(() => { }); } catch { /* 已经关了 */ } }
  if (!ctx) { stuck = false; const c = ctx = new A({ latencyHint: 'interactive' }); try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* 旧系统没有 */ }
    out = c.createGain(); out.gain.value = on ? .8 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .002; k.release.value = .12; out.connect(k).connect(c.destination); c.onstatechange = () => { if (c === ctx && c.state !== 'running' && c.state !== 'closed') revive(); }; if (!baked) bake(); }
  revive();
}
function bake() { if (baked < JOBS.length && ctx) { JOBS[baked++](); setTimeout(bake, 30); } } // 一次录一个，不让画面顿
function revive() {
  if (!ctx || document.hidden) return; const c = ctx; if (c.state !== 'running') c.resume()?.catch?.(() => { }); if (probing) return; probing = true; const t0 = c.currentTime;
  setTimeout(() => { probing = false; if (c === ctx && !document.hidden) stuck = c.state !== 'running' || c.currentTime <= t0; }, 350);
}
export function away(hidden) { if (!ctx) return; const c = ctx; if (hidden) { c.suspend()?.catch?.(() => { }); return; } stuck = false; Promise.resolve(c.state === 'running' ? c.suspend() : 0).catch(() => { }).then(() => { if (c === ctx) revive(); }); }
export const info = () => ({ ctx, stuck, state: ctx?.state });
const play = (n, rate = 1, vol = 1, at = 0) => { if (!on || !ctx || ctx.state !== 'running' || !B[n]) return; const s = ctx.createBufferSource(); s.buffer = B[n]; s.playbackRate.value = rate; if (vol === 1) s.connect(out); else { const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(out); } s.start(at ? ctx.currentTime + at : 0); };
export const tap = () => play('tap', .97 + Math.random() * .06), drop = () => play('drop'), no = () => play('no'), plates = () => play('plates'), win = () => play('win'), lose = () => play('lose'), tick = () => play('tick'), boom = () => play('boom'), smash = () => { play('boom', 1.2); play('crunch0', .8); }, gift = () => { play('bell', 1.5); play('bell', 2, .8, .09); play('bell', 3, .6, .18); };
// 连击音是一段写好的旋律（五声音阶，数字是离主音几个半音），每 5 下落在重音上；第 20 下以后从第 11 下接着循环
const TUNE = [0, 2, 4, 7, 9, 7, 9, 12, 14, 16, 14, 16, 12, 14, 19, 16, 19, 21, 19, 24], semi = s => 2 ** (s / 12);
export const match = (c, hot) => { const n = c <= 20 ? c - 1 : 10 + (c - 11) % 10, s = TUNE[n], big = c >= 5 && c % 5 === 0; play('bell', semi(s)); if (c > 3) play('bell', semi(s - 12), .35, .02); if (hot) play('bell', semi(s + 12), .3, .07); play('crunch' + (Math.random() * 3 | 0), .92 + Math.random() * .16, .9, .05); if (big) { play('boom', 1, .85, .05); play('bell', semi(s + 7), .5, .05); play('bell', semi(s + 4), .4, .1); } };
export const fever = () => { [0, 4, 7, 12, 16].forEach((s, i) => play('bell', semi(s), .6, i * .05)); play('boom', .8, 1, .2); };
export const setOn = v => { on = v; if (out) out.gain.value = v ? .8 : 0; };
