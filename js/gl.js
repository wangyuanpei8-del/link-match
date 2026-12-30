// 画面：直接用 WebGL2，不带引擎，载入快、每帧省。影子和遮蔽都提前烘在顶点和贴图里
import { SWEETS } from './sweets.js?v=5';
const PITCH = 1.02, FOV = .19, KEY = (v => v.map(x => x / Math.hypot(...v)))([-.5, .95, .42]), VIEW = [0, Math.sin(PITCH), Math.cos(PITCH)], f3 = v => `vec3(${v.map(x => x.toFixed(4)).join()})`;
export const CELLZ = 1.18, CAP = 44, NK = SWEETS.length;
const HEAD = `#version 300 es
precision highp float;`;
const LIT = `const vec3 L=${f3(KEY)},V=${f3(VIEW)};
vec3 tone(vec3 c){c=1.-exp(-c*1.32);float l=dot(c,vec3(.3,.55,.15));c=max(mix(vec3(l),c,1.14),0.);return sqrt(min(c,1.));}
// 头顶一块大柔光箱加侧面一条灯带，直接按反射方向算，不需要环境贴图
float box(vec3 r,float s){vec2 q=r.xz/max(r.y,.05)-vec2(-.55,.05);vec2 d=abs(q)-vec2(.34,.42);float a=1.-smoothstep(-s,s,max(d.x,d.y));vec2 q2=r.xz/max(r.y,.05)-vec2(1.25,.3);vec2 e=abs(q2)-vec2(.12,.7);return (a+.5*(1.-smoothstep(-s,s,max(e.x,e.y))))*smoothstep(.02,.2,r.y);}`;
const IVS = `layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;
vec3 place(vec3 p,out mat3 R){float cy=cos(iA.w),sy=sin(iA.w),cx=cos(iB.w),sx=sin(iB.w);R=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx);return R*(p*vec3(iB.x,iB.y,iB.x))+iA.xyz;}`;
const SRC = {
  item: [`${HEAD}layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aX;${IVS}uniform mat4 VP;uniform float bakeS;out vec3 n;out vec4 c,x;out vec3 o;out float g;
    void main(){mat3 R;vec3 p=place(aP.xyz,R);n=R*aN.xyz;c=vec4(aC.rgb*aC.rgb,aC.a);x=aX;x.y=mix(1.,x.y,bakeS);o=aP.xyz;g=iB.z;gl_Position=VP*vec4(p,1.);}`,
  `${HEAD}in vec3 n;in vec4 c,x;in vec3 o;in float g;uniform sampler2D N;out vec4 F;${LIT}
    void main(){vec3 m=normalize(n);vec2 q=o.xz*3.1+o.y*vec2(1.9,2.3);vec3 z=texture(N,q).rgb-.5;float gr=x.w;m=normalize(m+(z-dot(z,m)*m)*gr*.42);vec3 a=c.rgb*(1.+z.g*gr*.42);
      float w=.18+.5*x.z,nl=dot(m,L),df=clamp((nl+w)/(1.+w),0.,1.);vec3 sh=mix(mix(vec3(.12,.1,.13),a*.55+.12,x.z),vec3(1.),x.y);
      vec3 amb=mix(vec3(.40,.31,.27),vec3(.52,.60,.68),m.y*.5+.5)*mix(a*.35+x.x*.65,vec3(1.),x.x)*x.x;
      vec3 col=a*(vec3(1.62,1.5,1.32)*df*sh+amb);
      float fr=pow(1.-max(dot(m,V),0.),4.);col+=a*x.z*.35*fr*x.x; // 边缘透一点光，糕点才有软糯感
      vec3 h=normalize(L+V),r=reflect(-V,m);float gl=c.a,e=exp2(3.+gl*6.5);float s=pow(max(dot(m,h),0.),e)*(e+8.)*.012*gl*gl*x.y;
      float b=box(r,mix(.5,.05,gl))*gl*gl*(.075+.5*fr)*x.x;col+=vec3(1.,.97,.9)*(min(s,2.2)+b*2.1);
      col=mix(col,col*1.12+vec3(.13,.09,.05),g);F=vec4(tone(col),1.);}`],
  tile: [`${HEAD}layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=3) in vec4 iK;${IVS}uniform mat4 VP;out vec3 n,o;flat out vec4 k;out float g;
    void main(){mat3 R;vec3 p=place(aP,R);n=R*aN;o=aP;k=iK;g=iB.z;gl_Position=VP*vec4(p,1.);}`,
  `${HEAD}in vec3 n,o;flat in vec4 k;in float g;uniform sampler2D S;out vec4 F;${LIT}
    void main(){vec3 m=normalize(n);vec2 u=clamp(o.xz+.5,.012,.988);float top=smoothstep(.9,.99,n.y),s=mix(1.,texture(S,(u+vec2(mod(k.x+.5,5.)-.5,floor((k.x+.5)/5.)))*.2).r,top*k.y);
      vec2 e=abs(o.xz)-vec2(.32,.385);float rd=length(max(e,0.))+min(max(e.x,e.y),0.)-.15,rim=smoothstep(-.125,-.113,rd)*(1.-smoothstep(-.092,-.08,rd));
      vec3 a=mix(vec3(.98,.86,.68),vec3(.78,.42,.12),rim*top*.8);if(k.z>.5){vec2 q=o.xz;vec3 sp;
        if(k.z<2.5){float v=k.z<1.5?q.x:q.y,w=k.z<1.5?q.y:q.x;float ch=fract((abs(v)*1.+abs(w)*.55)*6.);float st=smoothstep(.0,.06,ch)*(1.-smoothstep(.5,.56,ch));sp=mix(vec3(1.,.93,.90),k.z<1.5?vec3(.92,.03,.10):vec3(.02,.25,.85),st);}
        else if(k.z<3.5){float an=atan(q.y,q.x)*12./6.28318;float st=smoothstep(-.08,.08,sin(an*6.28318));sp=mix(vec3(1.,.50,.02),vec3(.42,.02,.30),st);}
        else sp=.5+.5*cos(6.28318*(atan(q.y,q.x)/6.28318+vec3(0.,.33,.67)));
        a=mix(a,sp,k.w);}
      a=mix(a,vec3(1.,.40,.03),g*.95);
      float df=clamp((dot(m,L)+.25)/1.25,0.,1.);vec3 col=a*(vec3(1.05,.98,.87)*df*mix(vec3(.10,.09,.10),vec3(1.),s)+vec3(.30,.33,.36)*(.55+.45*s)*(m.y*.35+.65));
      float fr=pow(1.-max(dot(m,V),0.),4.);col+=vec3(1.,.97,.9)*box(reflect(-V,m),.09)*(.05+.6*fr)*(.4+.6*s);F=vec4(tone(col),1.);}`],
  cloth: [`${HEAD}layout(location=0) in vec2 aP;uniform mat4 VP;out vec2 w;void main(){w=aP*40.;gl_Position=VP*vec4(w.x,-.13,w.y,1.);}`,
  `${HEAD}in vec2 w;uniform sampler2D N;uniform vec4 B;uniform float fever;out vec4 F;${LIT}
    void main(){vec2 p=w*1.24,q=abs(fract(p)-.5),aa=fwidth(p)*.75;vec2 st=smoothstep(.25-aa,.25+aa,q);vec3 A=vec3(.045,.185,.170),C=vec3(.105,.325,.295),D=vec3(.200,.470,.425);
      float th=st.x+st.y;vec3 a=th<1.?mix(A,C,th):mix(C,D,th-1.);
      vec3 z=texture(N,w*vec2(2.7,.33)).rgb,y=texture(N,w*vec2(.33,2.7)).rgb;a*=.80+.22*(z.r+y.r)*.98;
      vec2 d=abs(w-B.xy)-B.zw;float e=length(max(d,0.));a*=mix(.62,1.,smoothstep(0.,1.1,e))*mix(1.,.62,smoothstep(2.,9.,e)); // 盘子之间压暗，外圈暗角
      a=mix(a,a.ggg*vec3(1.5,.34,.30)+vec3(.05,.0,.01),fever);F=vec4(tone(a*1.15),1.);}`],
  shade: [`${HEAD}layout(location=0) in vec2 aP;${IVS}uniform mat4 VP;out vec2 q;out float h;void main(){h=iA.y;q=aP*.78;vec2 c=iA.xz+vec2(.10+h*.55,.02-h*.35)+q*vec2(1.,1.04)*mix(.6,1.,min(iB.x,1.));gl_Position=VP*vec4(c.x,-.125,c.y,1.);h+=1.-min(iB.x,1.);}`,
  `${HEAD}in vec2 q;in float h;out vec4 F;void main(){vec2 d=abs(q)-.30;float r=length(max(d,0.))+min(max(d.x,d.y),0.);float s=.16+h*.35;F=vec4(.0,.03,.03,(1.-smoothstep(-s*.4,s+.06,r))*.62*clamp(1.-h*.75,0.,1.));}`],
  line: [`${HEAD}layout(location=0) in vec4 aP;layout(location=1) in vec4 aQ;uniform mat4 VP;out vec4 q;out vec2 s;void main(){q=vec4(aP.zw,aQ.xy);s=aQ.zw;gl_Position=VP*vec4(aP.x,.34,aP.y,1.);}`,
  `${HEAD}in vec4 q;in vec2 s;uniform vec4 T;uniform vec3 C;out vec4 F; // q: 当前点相对段起点的位置、段向量；s: 起点累计长度、总长
    void main(){float l=length(q.zw),k=clamp(dot(q.xy,q.zw)/max(l*l,1e-5),0.,1.),head=T.x*s.y-s.x;k=min(k,clamp(head/max(l,1e-4),0.,1.));if(head<0.)discard;float d=length(q.xy-q.zw*k);
      float w=.075*T.y,core=1.-smoothstep(w*.55,w,d),halo=exp(-d*d*42.)*.75;float a=max(core,halo)*T.y;vec3 c=mix(C,vec3(1.,.98,.9),core*(1.-smoothstep(0.,w*.8,d)*.55));F=vec4(c*a,a*mix(.25,1.,core));}`],
  crumb: [`${HEAD}layout(location=0) in vec3 aP;layout(location=1) in vec4 iO;layout(location=2) in vec4 iV;layout(location=3) in vec4 iC;uniform mat4 VP;uniform float t;out vec3 n,c;
    void main(){float a=t-iO.w,life=.55+iV.w*.45,u=a/life;vec3 p=vec3(0.);n=vec3(0.,1.,0.);c=iC.rgb*iC.rgb;if(a<0.||u>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float k=(1.-exp(-a*3.4))/3.4;vec3 o=iO.xyz+iV.xyz*k+vec3(0.,-4.6*a*a,0.);float fl=step(o.y,-.08);o.y=max(o.y,-.08);float s=iC.w*(1.-smoothstep(.6,1.,u));
      float g=iV.w*40.+a*(9.+iV.w*14.),cg=cos(g),sg=sin(g),h=iV.w*17.,ch=cos(h),sh=sin(h);mat3 R=mat3(ch,0.,-sh,0.,1.,0.,sh,0.,ch)*mat3(cg,sg,0.,-sg,cg,0.,0.,0.,1.);n=R*normalize(aP);gl_Position=VP*vec4(o+R*(aP*vec3(2.,.85,.85))*s,1.);}`,
  `${HEAD}in vec3 n,c;out vec4 F;${LIT}void main(){vec3 m=normalize(n);float s=pow(max(dot(m,normalize(L+V)),0.),60.);F=vec4(tone(c*(vec3(1.5,1.4,1.25)*clamp(dot(m,L)*.75+.25,0.,1.)+vec3(.4,.44,.48))+s*.7),1.);}`],
  glow: [`${HEAD}layout(location=0) in vec2 aP;layout(location=1) in vec4 iO;layout(location=2) in vec4 iC;uniform mat4 VP;uniform float t;out vec2 q;out vec4 c;out float u;void main(){u=(t-iO.w)/.42;q=aP;c=iC;if(u<0.||u>1.){gl_Position=vec4(2.,2.,2.,1.);return;}float s=iC.w*(.45+.75*(1.-pow(1.-u,3.)));gl_Position=VP*vec4(iO.x+aP.x*s,iO.y,iO.z+aP.y*s,1.);}`,
  `${HEAD}in vec2 q;in vec4 c;in float u;out vec4 F;void main(){float r=length(q),k=1.-u;float ring=exp(-pow((r-.35-.5*u)*9.,2.))*.5,co=exp(-r*r*9.)*k*k*.6;float a=(ring*k*k+co)*(1.-smoothstep(.85,1.,r));F=vec4(mix(c.rgb,vec3(1.,.97,.88),.35+.4*co)*a,a*.15);}`],
};
export class Stage {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }) || cv.getContext('webgl2'); if (!gl) throw Error('no-webgl2');
    this.P = {}; for (const [k, [v, f]] of Object.entries(SRC)) this.P[k] = this.program(v, f, k);
    this.VP = new Float32Array(16); this.VQ = new Float32Array(16); this.kx = this.ky = 0; this.kz = 1; this.fever = 0; this.board = [0, 0, 3.5, 5]; this.items = new Float32Array(CAP * NK * 8); this.tiles = new Float32Array(160 * 12); this.lines = [];
  }
  program(v, f, name) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(name + ' ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
  buf(data, dyn, target = this.gl.ARRAY_BUFFER) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }
  attr(loc, n, type, norm, stride, off, div = 0) { const gl = this.gl; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, stride, off); gl.vertexAttribDivisor(loc, div); }
  one(ab, k, ib) { const h = new Uint32Array(ab, 0, 2), out = []; out[k] = this.vao(this.buf(new Uint8Array(ab, 8, h[0])), new Uint8Array(ab, 8 + h[0], h[1]), SWEETS[k].hero, k, ib); this.gl.bindVertexArray(null); return out; }
  vao(vb, idx, [vo, n, io], k, ib) { const gl = this.gl, va = gl.createVertexArray(); gl.bindVertexArray(va); this.buf(idx, false, gl.ELEMENT_ARRAY_BUFFER); gl.bindBuffer(gl.ARRAY_BUFFER, vb); const o = vo * 20; this.attr(0, 3, gl.SHORT, true, 20, o); this.attr(1, 3, gl.BYTE, true, 20, o + 8); this.attr(2, 4, gl.UNSIGNED_BYTE, true, 20, o + 12); this.attr(3, 4, gl.UNSIGNED_BYTE, true, 20, o + 16); gl.bindBuffer(gl.ARRAY_BUFFER, ib); this.attr(4, 4, gl.FLOAT, false, 32, k * CAP * 32, 1); this.attr(5, 4, gl.FLOAT, false, 32, k * CAP * 32 + 16, 1); return { va, n, io }; }
  // 特效第一次画时显卡要现准备，会顿一下；开场盖着加载页先各画一遍
  warm(list) { this.line([[0, 0], [1, 0]], 0xffffff, 0); this.burst(0, 0, 0, 40, 1, 0); this.flash(0, .3, 0, 1, 0xffffff, 0); this.fever = .5; this.draw(list, .08); this.fever = 0; this.lines = []; this.pend = this.gend = 0; }
  meshes(ab, lod, ib) { // 每种点心一个顶点数组对象，实例数据各占一段
    const gl = this.gl, h = new Uint32Array(ab, 0, 2), vb = this.buf(new Uint8Array(ab, 8, h[0])), out = [], eb = gl.createBuffer();
    SWEETS.forEach((s, k) => { const [vo, n, io] = s[lod], va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); if (!k) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(ab, 8 + h[0], h[1]), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); const o = vo * 20; this.attr(0, 3, gl.SHORT, true, 20, o); this.attr(1, 3, gl.BYTE, true, 20, o + 8); this.attr(2, 4, gl.UNSIGNED_BYTE, true, 20, o + 12); this.attr(3, 4, gl.UNSIGNED_BYTE, true, 20, o + 16);
      gl.bindBuffer(gl.ARRAY_BUFFER, ib); this.attr(4, 4, gl.FLOAT, false, 32, k * CAP * 32, 1); this.attr(5, 4, gl.FLOAT, false, 32, k * CAP * 32 + 16, 1); out.push({ va, n, io: io * 2 }); });
    gl.bindVertexArray(null); return out;
  }
  init(boardBin, shadowImg) {
    const gl = this.gl, F = gl.FLOAT; this.iItems = this.buf(this.items.byteLength, true); this.iTiles = this.buf(this.tiles.byteLength, true); this.M = this.meshes(boardBin, 'board', this.iItems);
    { // 圆角瓷盘
      const pos = [], idx = [], C = 8, S = C * 4, HX = .47, HZ = .535, prof = [[.075, 0, 0], [.055, .012, -.4], [.036, .024, -.1], [.02, .023, .4], [.006, .006, .8], [0, -.03, 1], [.02, -.115, 1]]; // 向内缩、高度、法线外倾
      pos.push(0, 0, 0, 0, 1, 0); prof.forEach(([s, y, o], j) => { for (let i = 0; i < S; i++) { const q = i / C | 0, a = (q + (i % C) / (C - 1)) * Math.PI / 2, c = Math.cos(a), d = Math.sin(a), R = .15 - s, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; pos.push(sx * (HX - .15) + c * R, y, sz * (HZ - .15) + d * R, c * o, Math.sqrt(1 - Math.min(1, Math.abs(o)) ** 2), d * o); const p = 1 + j * S + i, r = 1 + j * S + (i + 1) % S; if (j) idx.push(p - S, r, p, p - S, r - S, r); else idx.push(0, r, p); } });
      this.tn = idx.length; this.tva = gl.createVertexArray(); gl.bindVertexArray(this.tva); this.buf(new Float32Array(pos)); this.attr(0, 3, F, false, 24, 0); this.attr(1, 3, F, false, 24, 12); this.buf(new Uint16Array(idx), false, gl.ELEMENT_ARRAY_BUFFER); gl.bindBuffer(gl.ARRAY_BUFFER, this.iTiles); this.attr(4, 4, F, false, 48, 0, 1); this.attr(5, 4, F, false, 48, 16, 1); this.attr(3, 4, F, false, 48, 32, 1);
    }
    const quad = this.buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), Q = () => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); this.attr(0, 2, F, false, 8, 0); };
    this.cva = gl.createVertexArray(); gl.bindVertexArray(this.cva); Q();
    this.sva = gl.createVertexArray(); gl.bindVertexArray(this.sva); Q(); gl.bindBuffer(gl.ARRAY_BUFFER, this.iTiles); this.attr(4, 4, F, false, 48, 0, 1); this.attr(5, 4, F, false, 48, 16, 1);
    this.ld = new Float32Array(3 * 6 * 8); this.lva = gl.createVertexArray(); gl.bindVertexArray(this.lva); this.lb = this.buf(this.ld.byteLength, true); this.attr(0, 4, F, false, 32, 0); this.attr(1, 4, F, false, 32, 16);
    { // 糖粒：低面数小圆球拉长
      const p = [], ix = [], A = 6, B = 4; for (let j = 0; j <= B; j++) for (let i = 0; i < A; i++) { const v = j / B * Math.PI, u = i / A * 2 * Math.PI; p.push(Math.cos(v), Math.sin(v) * Math.cos(u), Math.sin(v) * Math.sin(u)); if (j < B) { const a = j * A + i, b = j * A + (i + 1) % A; ix.push(a, a + A, b, b, a + A, b + A); } }
      this.pn = ix.length; this.pd = new Float32Array(700 * 12).fill(-99); this.pi = 0; this.pva = gl.createVertexArray(); gl.bindVertexArray(this.pva); this.buf(new Float32Array(p)); this.attr(0, 3, F, false, 12, 0); this.buf(new Uint16Array(ix), false, gl.ELEMENT_ARRAY_BUFFER); this.pb = this.buf(this.pd, true); this.attr(1, 4, F, false, 48, 0, 1); this.attr(2, 4, F, false, 48, 16, 1); this.attr(3, 4, F, false, 48, 32, 1);
    }
    this.gd = new Float32Array(40 * 8).fill(-99); this.gi = 0; this.gva = gl.createVertexArray(); gl.bindVertexArray(this.gva); Q(); this.gb = this.buf(this.gd, true); this.attr(1, 4, F, false, 32, 0, 1); this.attr(2, 4, F, false, 32, 16, 1); gl.bindVertexArray(null);
    const tex = (u, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); mip(); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
    tex(0, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shadowImg); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2); });
    tex(1, () => { const S = 128, h = new Float32Array(S * S * 3); let sd = 9; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < h.length; i++) h[i] = r(); const d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += h[((y + a + S) % S * S + (x + b + S) % S) * 3 + c] * (2 - Math.abs(a)) * (2 - Math.abs(b)) / 16; d[(y * S + x) * 4 + c] = Math.max(0, Math.min(255, 128 + (s - .5) * 420)); d[(y * S + x) * 4 + 3] = 255; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); });
    for (const k of ['item', 'cloth', 'tile']) { gl.useProgram(this.P[k].p); if (this.P[k].u.N) gl.uniform1i(this.P[k].u.N, 1); if (this.P[k].u.S) gl.uniform1i(this.P[k].u.S, 0); }
    gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
  }
  // 让 cols×rows 的盘面正好放进屏幕上的 rect（CSS 像素）
  view(cols, rows, rect, W, H, dpr, pad = .1) {
    const cv = this.cv, w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const X = cols / 2 + pad, Z = rows / 2 * CELLZ + pad * .6, pts = [[-X, 0, -Z], [X, 0, -Z], [-X, 0, Z], [X, 0, Z], [-X, .55, -Z + .4], [X, .55, -Z + .4]], f = 1 / Math.tan(FOV / 2), as = W / H, S = Math.sin(PITCH), C = Math.cos(PITCH);
    const pj = (p, D) => { const y = p[1] * C - p[2] * S, z = p[1] * S + p[2] * C - D; return [p[0] * f / as / -z, y * f / -z]; };
    let lo = 1, hi = 400, bb; for (let i = 0; i < 40; i++) { const D = (lo + hi) / 2; bb = [9, -9, 9, -9]; for (const p of pts) { const q = pj(p, D); bb = [Math.min(bb[0], q[0]), Math.max(bb[1], q[0]), Math.min(bb[2], q[1]), Math.max(bb[3], q[1])]; } D < Z + 2 || bb[1] - bb[0] > rect.w / W * 2 || bb[3] - bb[2] > rect.h / H * 2 ? lo = D : hi = D; }
    const D = hi, sx = (rect.x + rect.w / 2) / W * 2 - 1 - (bb[0] + bb[1]) / 2, sy = 1 - (rect.y + rect.h / 2) / H * 2 - (bb[2] + bb[3]) / 2, n = D * .4, r = D * 2.4, A = (r + n) / (n - r), B = 2 * r * n / (n - r), a = f / as;
    // 列主序：投影 × 观察
    this.VP.set([a, 0, 0, 0, 0, f * C + sy * S, A * S, -S, 0, -f * S + sy * C, A * C, -C, sx * D, sy * D, -A * D + B, D]); this.VP[4] = sx * -0; this.VP[4] = -sx * S; this.VP[8] = -sx * C; this.VP[5] = f * C - sy * S; this.VP[9] = -f * S - sy * C;
    this.W = W; this.H = H; this.board = [0, 0, cols / 2 - .1, rows / 2 * CELLZ - .1];
  }
  project(x, y, z) { const m = this.VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * this.W, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * this.H]; }
  burst(x, z, k, n, power, t) {
    const s = SWEETS[k], cs = [s.c1, s.c1, s.c2, 0xfff2d8], from = this.pi; for (let i = 0; i < n; i++) { const o = this.pi * 12, a = Math.random() * 6.283, e = Math.random(), v = (1.6 + 2.6 * Math.random()) * power, c = cs[Math.random() * 4 | 0]; this.pd.set([x + Math.cos(a) * .14, .18 + .3 * e, z + Math.sin(a) * .14, t + Math.random() * .02, Math.cos(a) * v, 2.6 + 3.4 * e * power, Math.sin(a) * v, Math.random(), (c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, .03 + .042 * Math.random() ** 2], o); this.pi = (this.pi + 1) % 700; }
    this.pend = Math.max(this.pend || 0, t + 1.05); const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); if (this.pi > from) gl.bufferSubData(gl.ARRAY_BUFFER, from * 48, this.pd, from * 12, (this.pi - from) * 12); else gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pd);
  }
  // 清盘时从上面撒一场糖粒
  rain(w, h, n, t) { const from = this.pi; for (let i = 0; i < n; i++) { const c = [0xef3f50, 0xffc24a, 0x58b7ff, 0x8be05a, 0xfff2d8][Math.random() * 5 | 0]; this.pd.set([(Math.random() - .5) * w, 3 + Math.random() * 2.5, (Math.random() - .5) * h, t + Math.random() * .35, (Math.random() - .5) * 1.5, 1 + Math.random(), 1, .85 + .15 * Math.random(), (c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, .05 + .035 * Math.random()], this.pi * 12); this.pi = (this.pi + 1) % 700; } this.pend = Math.max(this.pend || 0, t + 1.4); const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pd); }
  flash(x, y, z, size, c, t) { const gl = this.gl, o = this.gi * 8; this.gd.set([x, y, z, t, (c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, size], o); gl.bindBuffer(gl.ARRAY_BUFFER, this.gb); gl.bufferSubData(gl.ARRAY_BUFFER, o * 4, this.gd, o, 8); this.gi = (this.gi + 1) % 40; this.gend = t + .45; }
  line(pts, color, t) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([pts[i - 1], pts[i], L]); L += l; } this.lines.push({ seg, L, c: [(color >> 16) / 255, (color >> 8 & 255) / 255, (color & 255) / 255], t }); if (this.lines.length > 16) this.lines.shift(); }
  busy(t) { return t < this.pend || t < this.gend || this.lines.length > 0; }
  // list: [{k,x,y,z,yaw,s,sy,glow,tilt,ts}]，ts 是盘子大小，0 就不画盘子
  draw(list, t, hero, bakeS = 1) {
    const gl = this.gl, P = this.P, cnt = this.cnt || (this.cnt = new Int32Array(NK)), I = this.items, T = this.tiles; cnt.fill(0); let nt = 0;
    for (const q of list) { if (q.s > .004 && cnt[q.k] < CAP) { const o = (q.k * CAP + cnt[q.k]++) * 8; I[o] = q.x; I[o + 1] = q.y; I[o + 2] = q.z; I[o + 3] = q.yaw; I[o + 4] = q.s; I[o + 5] = q.sy; I[o + 6] = q.glow; I[o + 7] = q.tilt; } if (q.ts > .004 && nt < 160) { const o = nt++ * 12; T[o] = q.x; T[o + 1] = q.ty ?? q.y; T[o + 2] = q.z; T[o + 3] = 0; T[o + 4] = T[o + 5] = q.ts; T[o + 6] = q.glow; T[o + 7] = 0; T[o + 8] = q.k; T[o + 10] = q.sp || 0; T[o + 11] = .96; T[o + 9] = Math.max(0, Math.min(1, q.s * 1.3 - .3)) * bakeS; } }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.iItems); gl.bufferData(gl.ARRAY_BUFFER, I, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, this.iTiles); gl.bufferData(gl.ARRAY_BUFFER, T, gl.DYNAMIC_DRAW);
    const V = this.VQ, U = this.VP; for (let i = 0; i < 16; i += 4) { V[i] = U[i] * this.kz + this.kx * U[i + 3]; V[i + 1] = U[i + 1] * this.kz + this.ky * U[i + 3]; V[i + 2] = U[i + 2]; V[i + 3] = U[i + 3]; } // 镜头的轻微一震只加在画面上，点按判定不受影响
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); const use = k => { gl.useProgram(P[k].p); gl.uniformMatrix4fv(P[k].u.VP, false, V); return P[k].u; };
    let u = use('item'); gl.uniform1f(u.bakeS, bakeS); const M = hero || this.M; for (let k = 0; k < NK; k++) if (cnt[k]) { gl.bindVertexArray(M[k].va); gl.drawElementsInstanced(gl.TRIANGLES, M[k].n, gl.UNSIGNED_SHORT, M[k].io, cnt[k]); }
    if (nt) { use('tile'); gl.bindVertexArray(this.tva); gl.drawElementsInstanced(gl.TRIANGLES, this.tn, gl.UNSIGNED_SHORT, 0, nt); }
    if (t < this.pend) { u = use('crumb'); gl.uniform1f(u.t, t); gl.bindVertexArray(this.pva); gl.drawElementsInstanced(gl.TRIANGLES, this.pn, gl.UNSIGNED_SHORT, 0, 700); }
    gl.disable(gl.CULL_FACE); u = use('cloth'); gl.uniform4fv(u.B, this.board); gl.uniform1f(u.fever, this.fever); gl.bindVertexArray(this.cva); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); // 桌布最后画，被盘子挡住的像素就不用算了
    gl.depthMask(false); gl.enable(gl.BLEND);
    if (nt) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); use('shade'); gl.bindVertexArray(this.sva); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nt); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    this.lines = this.lines.filter(l => t - l.t < .36); for (const l of this.lines) { const a = Math.max(0, t - l.t), D = this.ld; let n = 0; for (const [p, q, s] of l.seg) { const dx = q[0] - p[0], dz = q[1] - p[1], m = Math.hypot(dx, dz) || 1, ux = dx / m * .4, uz = dz / m * .4, c = [[p[0] - ux - uz, p[1] - uz + ux], [q[0] + ux - uz, q[1] + uz + ux], [p[0] - ux + uz, p[1] - uz - ux], [q[0] + ux + uz, q[1] + uz - ux]]; for (const i of [0, 1, 2, 2, 1, 3]) { D[n++] = c[i][0]; D[n++] = c[i][1]; D[n++] = c[i][0] - p[0]; D[n++] = c[i][1] - p[1]; D[n++] = dx; D[n++] = dz; D[n++] = s; D[n++] = l.L; } }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lb); gl.bufferData(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW); u = use('line'); gl.uniform4f(u.T, Math.min(1, a / .07 + .15), 1 - Math.max(0, (a - .16) / .2), 0, 0); gl.uniform3fv(u.C, l.c); gl.bindVertexArray(this.lva); gl.drawArrays(gl.TRIANGLES, 0, n / 8); }
    if (t < this.gend) { u = use('glow'); gl.uniform1f(u.t, t); gl.bindVertexArray(this.gva); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 40); }
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.bindVertexArray(null);
  }
}
