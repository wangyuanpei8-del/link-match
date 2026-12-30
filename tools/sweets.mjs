// 十六种点心。每种是一组零件：d 距离场，c 颜色，g 光泽，t 透光，n 颗粒感
import { sin, cos, abs, min, max, hypot, atan2, PI, floor, exp, clamp, mix, ss, hex, mixc, rnd, noise, fbm, cell, smin, smax, ball, egg, box, cyl, cone, caps, torus, tri, rx, ry, rz, pose } from './sdf.mjs';
const P = (d, c, g = .3, t = .2, n = .2) => ({ d, c: Array.isArray(c) ? () => c : c, g, t, n });
const bake = (a, b, c, k = 5) => (x, y, z) => { const v = clamp(.5 + .75 * fbm(x * k, y * k, z * k)); return v < .5 ? mixc(a, b, v * 2) : mixc(b, c, v * 2 - 1); };
const golden = Array.from({ length: 60 }, (_, i) => { const y = 1 - (i + .5) / 30, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * cos(a), y, r * sin(a)]; });
const cream = hex(0xfffaf0), leafG = hex(0x4f9a3a);

// 草莓：尖朝上，底在 y=0
function berry(cx, cy, cz, s) {
  const body = (x, y, z) => { const t = clamp(y / .3), r = hypot(x, z), R = .145 * Math.pow(1 - t, .62) * (1 + .55 * t) + .001; return smax(egg(x, y - .1, z, .142, .2, .142), -y - .0, .06) * .9 + 0 * (r - R); };
  const seeds = golden.map(([a, b, c]) => { let k = .1; for (let i = 0; i < 24; i++) k -= body(a * k, .1 + b * k, c * k); return [a * k, .1 + b * k, c * k]; }).filter(p => p[1] > .03);
  const near = (x, y, z) => { let m = 9; for (const p of seeds) m = min(m, hypot(x - p[0], (y - p[1]) * .62, z - p[2])); return m; };
  const L = f => (x, y, z) => f((x - cx) / s, (y - cy) / s, (z - cz) / s);
  return P(L((x, y, z) => { const b = body(x, y, z); return (abs(b) < .03 ? b + .008 * (1 - ss(.004, .02, near(x, y, z))) : b) * s; }), L((x, y, z) => mixc(hex(0xffd766), mixc(hex(0xf0303a), hex(0xc90f25), ss(0, .28, y)), ss(.007, .011, near(x, y, z)))), .85, .45, .05);
}
// 奶油花：带螺旋棱
const dollop = (x, y, z, R, H, turns = 6, tw = 9) => { const t = clamp(y / H), a = atan2(z, x) * turns + t * tw, r = R * Math.pow(1 - t, .6) * (1 + .11 * cos(a) * (1 - t * .5)); const q = hypot(x, z); return smax((q - r) * .62, -y, .03); };

function cake() {
  // 三角切件，尖角朝前偏左
  const W = (x, z) => { const [a, , c] = ry(-.62)(x, 0, z); return max(tri(a, -(c + .02), .235, .03)); };
  const slab = (x, y, z, y0, y1, r, g = 0) => { const u = W(x, z) + r + g, v = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r; return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - r; };
  const sponge = (x, y, z) => min(slab(x, y, z, 0, .165, .022), slab(x, y, z, .235, .385, .022)) + .006 * (1 - ss(.1, .5, cell(x * 26, y * 26, z * 26)));
  const cr = (x, y, z) => { let d = min(slab(x, y, z, .15, .25, .03, .012), slab(x, y, z, .37, .47, .04, -.012) + .004 * noise(x * 9, y * 9, z * 9)); const a = x - .02, c = z + .07; return min(d, smin(d, dollop(a, y - .455, c, .185, .17, 7, 5), .02)); };
  const cut = (x, y, z) => { let m = 9; for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + .3; let r = .1; for (let k = 0; k < 14; k++) r -= W(r * cos(a), r * sin(a)); m = min(m, egg(x - r * cos(a), y - .2, z - r * sin(a), .058, .034, .058)); } return max(m, W(x, z) - .006); };
  return [P(sponge, bake(hex(0xf2c46c), hex(0xf9d98c), hex(0xffe7ab), 8), .12, .25, .8), P(cr, cream, .4, .45, .05), P(cut, (x, y, z) => mixc(hex(0xffb0a0), hex(0xe8323c), ss(0, .018, abs(y - .2))), .8, .5, .1), berry(.02, .53, -.07, .98)];
}
function macaron() {
  const shell = (x, y, z, s) => { const r = hypot(x, z), a = atan2(z, x), v = y * s; const dome = smax(egg(x, v - .055, z, .395, .185, .395), -(v - .07), .03);
    const foot = torus(x, v - .062, z, .345, .034) - .013 * noise(cos(a) * 17, v * 45, sin(a) * 17) - .009 * noise(cos(a) * 34, v * 60, sin(a) * 34); return min(dome, foot * .7); };
  const at = (x, y, z) => { const q = y - .235; return [x, q, z]; };
  const d = (x, y, z) => { const q = at(x, y, z)[1]; return min(shell(x, q, z, 1), shell(x, q, z, -1)); };
  const col = bake(hex(0x55b3e0), hex(0x6cc3ea), hex(0x86d2f2), 6);
  return [P(d, (x, y, z) => { const q = abs(y - .235); return mixc(hex(0x9bd9f0), col(x, y, z), ss(.075, .1, q)); }, .42, .25, .3), P((x, y, z) => cyl(x, y - .235, z, .338 + .008 * noise(x * 14, 0, z * 14), .048, .03), hex(0xfff3d8), .5, .45, .05)];
}
function qingtuan() {
  const B = (x, y, z) => smax(egg(x, y - .25, z, .345, .275, .345), -(y - .03), .05), G = f => (x, y, z) => { const [a, , c] = ry(-.5)(x, 0, z); return f(a, y, c); };
  // 前面切掉一角，露出豆沙
  const cut = G((x, y, z) => max(.03 - x * .8 + z * -.6, .03 + x * .8 - z * .6 - 9, .035 - (z * .95 + x * .3)));
  const wedge = G((x, y, z) => { const u = -(x * .82 + z * .57) + .04, v = -(-x * .82 + z * .57) + .04; return max(u, v); });
  const skin = (x, y, z) => { const b = B(x, y, z); return smax(max(b, -(b + .06)), -wedge(x, y, z), .018); };
  const bean = (x, y, z) => smax(B(x, y, z) + .055 + .009 * noise(x * 30, y * 30, z * 30), -wedge(x, y, z) + .008 + .008 * noise(x * 24, y * 24, z * 24), .015);
  const leaf = (x, y, z) => { const [a, , c] = ry(.75)(x, 0, z), w = .27 * Math.pow(max(0, 1 - (a / .5) ** 2), .75), bend = .05 * (a * a) * 4 + .012; return max(abs(y - bend + abs(c) * -.12) - .011, (abs(c) - w) * .7, abs(a) - .49) * .8; };
  return [P(skin, (x, y, z) => { const v = noise(x * 38, y * 38, z * 38); return mixc(mixc(hex(0x5a9c2e), hex(0x7dbb40), clamp(.5 + .6 * fbm(x * 5, y * 5, z * 5))), hex(0x3c7a24), ss(.45, .75, v) * .55); }, .72, .5, .1), P(bean, bake(hex(0x4a1512), hex(0x6b211c), hex(0x8a3029), 22), .35, .1, .6),
    P(leaf, (x, y, z) => { const [a, , c] = ry(.75)(x, 0, z); return mixc(hex(0x2f7a45), hex(0x57a75a), .5 + .5 * sin((c + abs(a) * .1) * 90)); }, .45, .4, .1)];
}
const rice = (x, y, z, k = 13) => { const c = cell(x * k, y * k * 1.15, z * k); return .021 * (ss(.15, .75, c) - .5); };
function nigiri() {
  const T = ry(.42), R = f => (x, y, z) => { const q = T(x, y, z); return f(...q); };
  const base = (x, y, z) => box(x, y - .145, z, .37, .145, .185, .12);
  const topY = x => .315 - .42 * x * x;
  const fish = (x, y, z) => { const e = max(0, abs(x) - .3); return box(x, y - topY(x) - .03 + z * z * 1.3, z, .45, .052, .235, .045) * .72 + e * 0; };
  const band = (x, y, z) => max(abs(x) - .062, min(box(x, y - .175, z, .5, .2, .222, .1), 9)) ;
  return [P(R((x, y, z) => base(x, y, z) + rice(x, y, z)), hex(0xfffdf6), .55, .55, .05),
    P(R(fish), (x0, y0, z0) => { const [x, y, z] = T(x0, y0, z0); const w = sin((x * 1.05 + abs(z) * .9 + .03 * noise(x * 5, 1, z * 5)) * 44); return mixc(mixc(hex(0xf9703a), hex(0xff8f55), .5 + .5 * fbm(x * 6, y * 6, z * 6)), hex(0xffe3cf), ss(.62, .93, w)); }, .85, .5, .05),
    P(R((x, y, z) => { const top = topY(x) - z * z * 1.3 + .092; const o = max(abs(z) - .252, y - top, -y + .004), i = max(abs(z) - .236, y - top + .014); return max(abs(x + .02) - .065, max(o, -i)) * .8; }), bake(hex(0x14241d), hex(0x1c3228), hex(0x2a463a), 30), .4, .05, .5)];
}
function donut() {
  const R = .265, dough = (x, y, z) => hypot(hypot(x, z) - R, (y - .16) * 1.02) - .158;
  const edge = a => .012 * sin(a * 5 + 1) + .014 * sin(a * 8) + .008 * sin(a * 13 + 2);
  const glaze = (x, y, z) => { const a = atan2(z, x), e = .165 + edge(a); return smax(dough(x, y, z) - .019, e - y, .03); };
  const cs = [0xffe14d, 0x57c7ff, 0xffffff, 0x8be05a, 0xff7a3c].map(hex), S = [];
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, b = (rnd(i) * 2 - 1) * 1.25, r = R + sin(b) * .176, y = .16 + cos(b) * .176, th = rnd(i, 5) * PI, tx = [-sin(a), 0, cos(a)], ty = [cos(b) * cos(a), -sin(b), cos(b) * sin(a)], u = tx.map((v, k) => (v * cos(th) + ty[k] * sin(th)) * .024), p = [r * cos(a), y, r * sin(a)]; S.push([p.map((v, k) => v - u[k]), p.map((v, k) => v + u[k]), cs[i % 5]]); }
  const near = (x, y, z) => { let m = 9, k = 0; for (let i = 0; i < S.length; i++) { const d = caps(x, y, z, S[i][0], S[i][1], .0125); if (d < m) { m = d; k = i; } } return [m, k]; };
  return [P(dough, (x, y, z) => mixc(bake(hex(0xd98a3a), hex(0xe59b48), hex(0xefb063), 6)(x, y, z), hex(0xffe2a8), exp(-((y - .15) ** 2) / .0012) * .8), .25, .2, .5), P(glaze, (x, y, z) => mixc(hex(0xff6fa5), hex(0xff8dbb), .5 + .5 * noise(x * 4, y * 4, z * 4)), .95, .3, .02), P((x, y, z) => near(x, y, z)[0], (x, y, z) => S[near(x, y, z)[1]][2], .6, .2, 0)];
}
function tart() {
  const N = 16, wall = (x, y, z) => { const a = atan2(z, x), r = hypot(x, z), t = clamp(y / .3), f = .016 * cos(a * N) * (.4 + t), Ro = .27 + .125 * t + f, o = smax((r - Ro) * .85, abs(y - .15) - .15 + .008 * cos(a * N + 1), .035), i = max((r - Ro + .058) * .85, .06 - y); return smax(o, -i, .035) + .003 * sin(y * 95 + 2 * noise(x * 8, y * 8, z * 8)); };
  const egg1 = (x, y, z) => max(cyl(x, y - .19, z, .345, .07 + .012 * (1 - (hypot(x, z) / .33) ** 2) + .004 * noise(x * 8, 0, z * 8), .03), hypot(x, z) - .245 - .125 * y / .3);
  return [P(wall, (x, y, z) => mixc(bake(hex(0xd08a35), hex(0xe5a54c), hex(0xf3c372), 9)(x, y, z), hex(0xb0621f), ss(.24, .31, y) * .55), .3, .15, .5),
    P(egg1, (x, y, z) => mixc(hex(0xffa012), hex(0xffb52e), .5 + .5 * noise(x * 5, 0, z * 5)), .92, .5, .02),
    P((x, y, z) => { let m = 9; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + .19 * rnd(i, 3), s = .03 + .035 * rnd(i, 4); m = min(m, hypot(x - r * cos(a), z - r * sin(a)) - s + .014 * noise(x * 28, i, z * 28)); } return max(abs(egg1(x, y, z)) - .004, .1 - y, m); }, (x, y, z) => mixc(hex(0x8a3c10), hex(0xb35a1c), .5 + .5 * noise(x * 30, 0, z * 30)), .92, .2, .02)];
}
function dango() {
  const T = ry(.72), R = f => (x, y, z) => { const q = T(x, y, z); return f(q[0], q[1], q[2]); }, cs = [hex(0xff9db4), hex(0xfffaf0), hex(0x8fc85a)], X = [-.245, .02, .285];
  const b = (x, y, z, i) => smax(egg(x - X[i], y - .175, z, .15, .17, .172), -(y - .008), .03);
  return [...X.map((_, i) => P(R((x, y, z) => b(x, y, z, i)), (x, y, z) => mixc(cs[i], cs[i].map(v => v * .93), .5 + .5 * noise(x * 16, y * 16, z * 16)), .82, .6, .05)),
    P(R((x, y, z) => caps(x, y, z, [-.56, .175, 0], [.49, .175, 0], .021)), bake(hex(0xc99655), hex(0xddb070), hex(0xeac58c), 14), .25, .1, .4)];
}
function cupcake() {
  const N = 22, cup = (x, y, z) => { const a = atan2(z, x), t = clamp(y / .33), r = hypot(x, z), R = .225 + .085 * t + .011 * (abs(((a / (2 * PI) * N) % 1 + 1) % 1 - .5) * 4 - 1); return smax((r - R) * .8, abs(y - .165) - .165, .012); };
  const muff = (x, y, z) => egg(x, y - .32, z, .318, .085, .318) + .006 * noise(x * 20, y * 20, z * 20);
  const swirl = (x, y, z) => { const v = y - .33, r = hypot(x, z), a = atan2(z, x); let m = 9; for (let k = -1; k < 5; k++) { const t = (k + a / (2 * PI) + .5) / 3.35; if (t < -.12 || t > 1.1) continue; const u = clamp(t), R = .205 * (1 - u) ** .85, h = .05 + u * .27, w = .094 - .04 * u; m = min(m, hypot(r - R, (v - h) * 1.1) - w); } return min(m, cone(x, v, z, .22, .02, .33, .01)) * .7; };
  const bl = (x, y, z) => { const v = y - .74; const d = egg(x, v, z, .098, .09, .098), r = hypot(x, z), a = atan2(z, x); return smax(d, -(hypot(r - 0, v - .1) - .042 - .012 * cos(a * 5)), .012); };
  return [P(cup, (x, y, z) => mixc(hex(0xfff3df), hex(0xf6d9b8), ss(-.3, .5, cos(atan2(z, x) * N))), .25, .3, .1), P(muff, bake(hex(0xc07a34), hex(0xd6934a), hex(0xe2a860), 9), .15, .15, .7), P(swirl, (x, y, z) => mixc(hex(0x9a6be0), hex(0xbf98f4), ss(.35, .7, y)), .5, .4, .03), P(bl, (x, y, z) => mixc(hex(0x27346f), hex(0x5a6fb4), clamp(.4 + .7 * fbm(x * 12, y * 12, z * 12))), .4, .15, .15)];
}
function croissant() {
  // 月牙：沿圆弧走，中间粗两头细，一节一节
  const C = (x, z) => { const q = z + .2, a = atan2(x, q), r = hypot(x, q); return [a, r]; };
  const L = 1.5, R = .29;
  const d = (x, y, z) => { const [a, r] = C(x, z), t = clamp(a / L, -1, 1), s = t * 3.6, f = s - floor(s + .5), seg = 1 - 1.9 * f * f * .32; const w = (.192 * (1 - t * t) ** .55 + .03) * seg, over = max(0, abs(a) - L) * r; const u = r - R, v = (y - .035 - w * .82) / .93; return (hypot(u, v, over) - w + .0035 * sin((a * 1.4 + abs(v) * 2 + u * 3 * sign1(t)) * 46)) * .72; };
  const sign1 = t => t < 0 ? -1 : 1;
  return [P((x, y, z) => { const c = cos(.12), s = sin(.12); return smax(d(c * x + s * z, y, -s * x + c * z), -y + .004, .02); }, (x, y, z) => { const [a] = C(x, z), t = clamp(a / L, -1, 1), s = t * 3.6, f = abs(s - floor(s + .5)) * 2; const st = .5 + .5 * sin((a * 1.4 + y * 2.4) * 46); return mixc(mixc(hex(0xc8701e), hex(0xe89a3c), clamp(.45 + .6 * fbm(x * 7, y * 7, z * 7) + st * .25)), mixc(hex(0xf8cf82), hex(0x8f4410), ss(.12, .3, y)), ss(.55, .98, f) * .75); }, .62, .18, .35)];
}
function pudding() {
  const body = (x, y, z) => cone(x, y, z, .345, .255, .4, .05);
  const drip = (x, y, z) => { const a = atan2(z, x), n = .36 - .075 * max(0, sin(a * 4 + 1.1)) ** 2 - .05 * max(0, sin(a * 7 + 3)) ** 2; return smax(cone(x, y, z, .345 + .013, .255 + .015, .418, .05), n - y, .025); };
  const pool = (x, y, z) => cyl(x, y - .012, z, .405 + .012 * noise(x * 5, 0, z * 5), .018, .016);
  const cr = (x, y, z) => dollop(x, y - .405, z, .135, .13, 7, 5), ch = (x, y, z) => smax(egg(x, y - .59, z, .092, .088, .092), -(hypot(x, y - .69, z) - .03), .03), stem = (x, y, z) => min(caps(x, y, z, [0, .65, 0], [.02, .74, -.01], .011), caps(x, y, z, [.02, .74, -.01], [.07, .82, -.02], .011));
  return [P(body, (x, y, z) => mixc(hex(0xffd45e), hex(0xffe289), ss(0, .4, y)), .75, .6, .02), P((x, y, z) => min(drip(x, y, z), pool(x, y, z)), (x, y, z) => mixc(hex(0x7a2c08), hex(0xb4541a), .5 + .5 * noise(x * 5, y * 5, z * 5)), .97, .35, 0), P(cr, cream, .4, .45, .03), P(ch, hex(0xd3122b), .97, .35, 0), P(stem, hex(0x5c8a2c), .3, .2, .1)];
}
function pig() {
  const T = (x, y, z) => rx(-.16)(x, y, z), H = (x, y, z) => smax(smin(egg(x, y - .24, z, .37, .27, .345), egg(x, y - .14, z, .385, .16, .36), .05), -y + .006, .05);
  const on = (x, y, k = .5) => { let z = k; for (let i = 0; i < 30; i++) z -= H(x, y, z) * .8; return z; };
  const nz = on(0, .21), ez = on(.15, .3), cz = on(.24, .19);
  const ear = (x, y, z) => { const u = abs(x) - .215, [a, b] = rz(.5)(u, y - .47, 0); return smax(egg(a, b, z - .05, .095, .125, .045), -(egg(a, b + .01, z - .105, .055, .08, .035)), .02); };
  const snout = (x, y, z) => { const h = min(...[-1, 1].map(s => egg(x - s * .043, y - .215, z - nz - .075, .02, .032, .04))); return smax(box(x, y - .215, z - nz - .01, .112, .078, .062, .06), -h, .012); };
  const eyes = (x, y, z) => egg(abs(x) - .15, y - .31, z - ez, .031, .038, .022);
  const pk = hex(0xff8298), sk = hex(0xffc4c4);
  return [P((x, y, z) => smin(H(x, y, z), ear(x, y, z), .03), (x, y, z) => { const ch = 1 - ss(.035, .085, hypot(abs(x) - .255, y - .2, z - cz)), er = ss(.45, .58, y); return mixc(sk, pk, max(ch * .8, er * .75)); }, .45, .6, .1), P(snout, (x, y, z) => mixc(hex(0xff7590), hex(0x8c2a40), max(...[-1, 1].map(s => 1 - ss(.016, .03, hypot(x - s * .043, (y - .215) * .7)))) * ss(nz - .02, nz + .02, z) * .9), .5, .5, .03), P(eyes, hex(0x2a1a1c), .98, 0, 0)];
}
function melon() {
  // 西瓜雪糕，斜靠着面向玩家
  const shape = (x, y) => { const h = y - .02, w = .27; return h > 0 ? smax(abs(x) - w, h - .4, .3) : hypot(max(abs(x) - w + .06, 0), max(-h - .24 + .06, 0)) + min(max(abs(x) - w + .06, -h - .24 + .06), 0) - .06; };
  const slab = (x, y, z, g = 0) => { const u = shape(x, y) + .05 + g, v = abs(z) - .1 + .05; return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - .05; };
  const biteD = (x, y) => min(hypot(x - .27, y - .4) - .13, hypot(x - .13, y - .47) - .075, hypot(x - .31, y - .26) - .06);
  const ice = (x, y, z) => smax(slab(x, y, z) + .0025 * noise(x * 22, y * 22, z * 22), -biteD(x, y), .02);
  const sd = [[-.12, .25], [.05, .3], [-.05, .13], [.13, .15], [-.17, .08], [.03, .02], [.18, .02], [-.08, .38]].map(([a, b], i) => [a, b, (rnd(i) - .5) * .8]);
  const seed = (x, y, z) => min(...sd.map(([a, b, r]) => { const [u, v] = rz(r)(x - a, y - b, 0); return egg(u, v, abs(z) - .1, .021, .034, .013); }));
  const stick = (x, y, z) => box(x, y + .36, z, .052, .17, .024, .022);
  const parts = [P((x, y, z) => max(ice(x, y, z), -.075 - y - 0), (x, y, z) => mixc(mixc(hex(0xf0384a), hex(0xff5f68), clamp(.5 + .6 * fbm(x * 8, y * 8, z * 8))), hex(0xffa9a0), clamp(1 - biteD(x, y) / .05) * .5), .6, .6, .25), P((x, y, z) => max(ice(x, y, z), y + .075, -.128 - y), hex(0xf4ffe2), .6, .6, .1), P((x, y, z) => max(ice(x, y, z), y + .128), (x, y, z) => mixc(hex(0x2f9e44), hex(0x57c45c), ss(-.1, .5, sin(x * 42 + 2 * noise(x * 6, y * 20, 0)))), .6, .5, .1), P(seed, hex(0x2a1512), .9, 0, 0), P(stick, bake(hex(0xd9ab68), hex(0xe6bf82), hex(0xf0d09a), 12), .2, .1, .4)];
  const r = rx(-.98), t = rz(.2); return pose(parts, (x, y, z) => { const a = r(x, y - .2, z + .03); return t(a[0], a[1], a[2]).map(v => v / 1.0); });
}
function onigiri() {
  const B = (x, y, z, g = 0) => { const u = tri(x, y, .215, .085) + .09 + g, v = abs(z) - .15 + .09; return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - .09; };
  const f = (x, y, z) => B(x, y, z) + rice(x, y, z, 14) * .62;
  const nori = (x, y, z) => { const s = B(x, y, z, 0); return smax(max(abs(s - .012) - .011, abs(x) - .165), y - .015, .01) * .9; };
  const face = [P(f, hex(0xfffefa), .5, .55, .05), P(nori, bake(hex(0x12231b), hex(0x1b3126), hex(0x2c4a3c), 26), .4, .05, .6),
    P((x, y, z) => min(egg(abs(x) - .075, y + .07, z - .172, .024, .03, .011), 9), hex(0xffffff), .5, .2, 0), P((x, y, z) => max(abs(hypot(x, (y + .105)) - .034) - .0085, y + .11, abs(z - .172) - .009), hex(0xffffff), .5, .2, 0)];
  const r = rx(-.5); return pose(face, (x, y, z) => r(x, y - .255, z + .02).map(v => v / 1.0));
}
function choco() {
  const dome = (x, y, z) => smax(egg(x, y - .09, z, .335, .36, .335), -(y - .075), .03), bis = (x, y, z) => cyl(x, y - .042, z, .385 + .008 * cos(atan2(z, x) * 26), .042, .02) + .003 * noise(x * 26, y * 26, z * 26);
  const flakes = Array.from({ length: 7 }, (_, i) => { const a = i * 1.9 + .4, b = .5 + .45 * rnd(i, 2), p = [sin(b) * cos(a) * .335, .09 + cos(b) * .36, sin(b) * sin(a) * .335]; return [...p, .03 + .022 * rnd(i, 8)]; });
  const gold = (x, y, z) => max(abs(dome(x, y, z) - .003) - .004, min(...flakes.map(f => hypot(x - f[0], y - f[1], z - f[2]) - f[3] - .014 * noise(x * 40, y * 40, z * 40))));
  const rasp = (x, y, z) => { const v = y - .53; let m = egg(x, v, z, .075, .09, .075); for (const g of golden) if (g[1] > -.75) m = min(m, ball(x - g[0] * .08, v - g[1] * .095, z - g[2] * .08, .0265)); return m; };
  const lf = (x, y, z) => { const q = rz(-.35)(x - .11, y - .46, 0), w = .062 * Math.sqrt(max(0, 1 - (q[0] / .12) ** 2)); return max(abs(q[1] + z * z * 1.5) - .009, (abs(z - .03) - w) * .8); };
  return [P(bis, bake(hex(0xb87a3c), hex(0xcf9450), hex(0xddaa68), 12), .15, .1, .8), P(dome, (x, y, z) => mixc(hex(0x35150c), hex(0x4d2113), .5 + .5 * noise(x * 3, y * 3, z * 3)), 1, .05, 0), P(gold, hex(0xffcf4a), .95, 0, .1), P(rasp, (x, y, z) => mixc(hex(0xb80f3e), hex(0xe63a62), .5 + .5 * noise(x * 14, y * 14, z * 14)), .7, .5, .05), P(lf, hex(0x46a551), .5, .4, .1)];
}
function roll() {
  const Rr = .325, pitch = .118, sp = (x, y) => { const r = hypot(x, y), a = atan2(y, x); let m = 9; for (let k = 0; k < 4; k++) { const R = (k + a / (2 * PI) + .32) * pitch; if (R > -.02) m = min(m, abs(r - R)); } return max(m - .034, r - Rr); };
  const ringD = (x, y) => abs(hypot(x, y) - Rr + .03) - .034;
  const sponge = (x, y, z) => smax(min(sp(x, y), ringD(x, y)), abs(z) - .16, .02) * .85 + .005 * (1 - ss(.1, .5, cell(x * 24, y * 24, z * 24)));
  const cr = (x, y, z) => { const u = hypot(x, y) - Rr + .02, v = abs(z) - .147; return max(u, v); };
  const bn = (x, y, z) => min(...[[.02, .02], [-.15, .1], [.12, -.14], [.17, .1], [-.09, -.17]].map(([a, b]) => egg(x - a, y - b, z - .145, .033, .028, .026)));
  const r = rx(-.72), t = ry(.0); return pose([P(sponge, bake(hex(0x6e9a30), hex(0x86b23e), hex(0x9cc554), 9), .12, .25, .8), P(cr, cream, .4, .45, .05), P(bn, hex(0x7a2520), .75, .15, .1)], (x, y, z) => r(...t(x, y - .305, z + .02)));
}
function gelato() {
  const cn = (x, y, z) => { const a = atan2(z, x), h = y + .5, t = clamp(h / .5), R = .02 + .2 * t, r = hypot(x, z), u = a * 7, v = h * 38; const w = max(abs(sin((u + v) / 2)), 0) , w2 = abs(sin((u - v) / 2)); return smax((r - R) * .9 + .012 * (min(w, w2) > .28 ? ss(.28, .6, min(w, w2)) : 0) * t, abs(h - .25) - .25, .02) * .85; };
  const rim = (x, y, z) => cyl(x, y + .02, z, .232, .036, .02);
  const sc = (x, y, z) => { const b = ball(x, y - .15, z, .238) + .011 * fbm(x * 9, y * 9, z * 9), a = atan2(z, x), sk = torus(x, y - .035, z, .2, .05 + .013 * sin(a * 6) + .01 * sin(a * 11 + 1)); return smin(b, sk, .035) * .9; };
  const ch = golden.filter((g, i) => i % 3 == 0 && g[1] > -.3).map((g, i) => [g[0] * .232, .15 + g[1] * .232, g[2] * .232, rnd(i) * 3]);
  const chip = (x, y, z) => min(...ch.map(c => { const q = ry(c[3])(x - c[0], y - c[1], z - c[2]); return box(...q, .027, .02, .018, .009); }));
  const wafer = (x, y, z) => { const q = rz(-.45)(x - .13, y - .33, z + .03); return cyl(q[0], q[1], q[2], .042, .17, .01); };
  const r = rx(-1.12), t = rz(.34); return pose([P(min2(cn, rim), (x, y, z) => mixc(hex(0xd58f3f), hex(0xf0b767), clamp(.5 + .6 * fbm(x * 9, y * 9, z * 9))), .3, .15, .4), P(sc, (x, y, z) => mixc(hex(0x6fd9b8), hex(0x98ecd2), clamp(.5 + .7 * fbm(x * 6, y * 6, z * 6))), .5, .5, .2), P(chip, hex(0x3a1a10), .6, 0, 0), P(wafer, (x, y, z) => { const q = rz(-.45)(x - .13, y - .33, z + .03); return mixc(hex(0xe0a050), hex(0x7a3d18), ss(.2, .6, sin(q[1] * 55 + atan2(q[2], q[0]) * 2))); }, .3, .1, .3)], (x, y, z) => { const a = r(x, y - .235, z + .06); return t(...a).map((v, i) => v + (i == 1 ? .02 : 0)); });
}
// 三样机关：合着的蒸笼、饼干砖、彩虹糖
function steamer() {
  const bam = bake(hex(0xc58a45), hex(0xdba65e), hex(0xecc383), 7), N = 26;
  const ring = (x, y, z, y0, y1, R) => { const r = hypot(x, z); return max(abs(r - R + .03) - .03, abs(y - (y0 + y1) / 2) - (y1 - y0) / 2) - .006 + .0035 * cos(atan2(z, x) * N * 2); };
  const body = (x, y, z) => max(ring(x, y, z, .012, .2, .4)), hoop = (x, y, z) => min(...[.05, .165, .255].map(h => torus(x, y - h, z, .402, .017)));
  const lid = (x, y, z) => { const r = hypot(x, z), top = .3 + .075 * (1 - (r / .38) ** 2); return smax(max(r - .385, .2 - y), (y - top - .009 * sin((x + z) * 62) * sin((x - z) * 62)) * .8, .03) * .85; };
  const knob = (x, y, z) => { const q = ry(-.5)(x, y, z), r = hypot(q[0], q[1] - .36); return max(hypot(r - .085, q[2]) - .021, .34 - q[1]); };
  return [P(body, bam, .3, .1, .5), P(hoop, bake(hex(0x9a5f26), hex(0xb1742f), hex(0xc58a45), 9), .4, .1, .3), P(lid, (x, y, z) => mixc(bam(x, y, z), hex(0xa56a2c), ss(.1, .8, -sin((x + z) * 62) * sin((x - z) * 62)) * .7), .3, .1, .4), P(knob, hex(0x8a4f1e), .5, .1, .2)];
}
function brick() {
  const one = (x, y, z, a) => { const q = ry(a)(x, y, z), u = q[0], v = q[2], e = .014 * cos(u * 52), f = .014 * cos(v * 52); const d = box(u, q[1], v, .375 + f, .085, .375 + e, .03); let h = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) h = min(h, hypot(u - i * .19, v - j * .19)); return smax(d * .85, -max(h - .021, .05 - q[1]), .012) + .003 * noise(x * 30, y * 30, z * 30); };
  const col = (x, y, z) => { const r = max(abs(x), abs(z)); return mixc(bake(hex(0xdba050), hex(0xe9b566), hex(0xf4cd88), 7)(x, y, z), hex(0xa8602a), ss(.29, .4, r) * .75); };
  return [P((x, y, z) => one(x, y - .09, z, .06), col, .22, .1, .7), P((x, y, z) => box(x, y - .2, z, .335, .04, .335, .03) + .008 * noise(x * 9, 0, z * 9), hex(0x4a2012), .8, .1, .05), P((x, y, z) => one(x, y - .315, z, -.05), col, .22, .1, .7)];
}
function lolly() {
  const R = .325, cs = [0xff3f55, 0xff9a2a, 0xffdf3a, 0x4fc85a, 0x35a8f2, 0x9a5fe8].map(hex), arm = (x, y) => { const r = hypot(x, y), a = atan2(y, x) / (2 * PI) * 6 + r * 7.5; return ((a % 6) + 6) % 6; };
  const parts = cs.map((c, i) => P((x, y, z) => { const t = arm(x, y), f = abs(((t - i - .5 + 9) % 6) - 3), r = hypot(x, y); const d = smax(hypot(max(r - R + .075, 0), z) - .085 + .012 * ss(.3, .5, f), r - R, .02); return max(d, (f - .5) * min(r, .3) * .75) * .8; }, c, .95, .4, 0));
  parts.push(P((x, y, z) => caps(x, y, z, [0, -.24, 0], [0, -.6, 0], .026), hex(0xffffff), .5, .3, .1), P((x, y, z) => { const v = y + .36; const a = abs(x); return min(egg(a - .075, v - .022 * 0, z - .05, .075, .05, .028), ball(x, v, z - .055, .034)); }, hex(0xff5a86), .7, .3, .05));
  const r = rx(-.85), t = rz(.22); return pose(parts, (x, y, z) => t(...r(x, y - .31, z + .1)));
}
const min2 = (a, b) => (x, y, z) => min(a(x, y, z), b(x, y, z));

export const SWEETS = [
  ['cake', '草莓蛋糕', cake, 0xff4d5a, 0xfff4e2], ['macaron', '海盐马卡龙', macaron, 0x6cc3ea, 0xfff3d8], ['qingtuan', '豆沙青团', qingtuan, 0x7dbb40, 0x7a2a24], ['nigiri', '三文鱼寿司', nigiri, 0xff8248, 0xffffff],
  ['donut', '草莓甜甜圈', donut, 0xff7fb0, 0xffe14d], ['tart', '葡式蛋挞', tart, 0xffcf33, 0xd8923f], ['dango', '三色团子', dango, 0xff9db4, 0x8fc85a], ['cupcake', '蓝莓杯子蛋糕', cupcake, 0xb088f0, 0x33428a],
  ['croissant', '黄油可颂', croissant, 0xe0923a, 0xf8cf82], ['pudding', '焦糖布丁', pudding, 0xffd45e, 0x8a3a10], ['pig', '小猪奶黄包', pig, 0xffb9bd, 0xffe08a], ['melon', '西瓜雪糕', melon, 0xf5404f, 0x3fae4e],
  ['onigiri', '海苔饭团', onigiri, 0xffffff, 0x1f382c], ['choco', '金箔巧克力', choco, 0x54251a, 0xffcf4a], ['roll', '抹茶红豆卷', roll, 0x86b23e, 0xfffaf0], ['gelato', '薄荷冰淇淋', gelato, 0x86e3c8, 0xe0a050],
  ['steamer', '小蒸笼', steamer, 0xdba65e, 0xffffff], ['brick', '饼干砖', brick, 0xe9b566, 0x6a3018], ['lolly', '彩虹糖', lolly, 0xff3f55, 0x35a8f2],
];
