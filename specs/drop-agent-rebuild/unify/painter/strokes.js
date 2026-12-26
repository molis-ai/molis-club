// 笔触（第二步以后）和 Link 的海岸、Tool 的桌子是同一套，取自 tool-redo 2026-12-25 05:01 的 strokes.js。
// 只换了第一步的底稿：室内的调子、窗外的天、地板往里走的笔。mood 是时辰，见 paint.sh。
// loose：只用大笔。松的一张和细的一张来自同一份底稿，颜色和位置对得上。
window.paint = async ({ meta, W, H, seed, mood = {}, show = '', keep = 1, loose = 0 }) => {
  const c = document.createElement('canvas');c.width = W;c.height = H;
  const g = c.getContext('webgl2', { preserveDrawingBuffer: true, alpha: false, antialias: false });
  g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
  const load = async (n, T) => new T(await (await fetch('/' + n)).arrayBuffer());
  const { w, h } = meta;
  const FULL = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
  const prog = (vs, fs) => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(x)); g.attachShader(P, x); } g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) console.log(g.getProgramInfoLog(P)); return P; };
  const bind = (P, o, t = {}) => { g.useProgram(P); for (const k in o) { const l = g.getUniformLocation(P, k), x = o[k]; if (Array.isArray(x)) g['uniform' + x.length + 'f'](l, ...x); else g.uniform1f(l, x); } let i = 0; for (const k in t) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t[k]); g.uniform1i(g.getUniformLocation(P, k), i++); } };
  const param = (min, mag) => { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, min); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, mag); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); };
  // OpenImageIO 是从上往下存的，翻过来放
  const flip = (a, ch) => { const n = w * ch, o = new a.constructor(a.length); for (let y = 0; y < h; y++) o.set(a.subarray(y * n, y * n + n), (h - 1 - y) * n); return o; };
  const data = (a, inF, f, t, filt) => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, inF, w, h, 0, f, t, a); param(filt, filt); return x; };
  const target = (mip, F = g.RGBA16F) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(W, H))) + 1 : 1, F, W, H); param(mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR, g.LINEAR); return t; };
  const fbo = (...t) => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); t.forEach((x, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, x, 0)); g.drawBuffers(t.map((_, i) => g.COLOR_ATTACHMENT0 + i)); return f; };
  const mips = (t) => { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.generateMipmap(g.TEXTURE_2D); };
  const lit = data(flip(await load('lit.f16', Uint16Array), 4), g.RGBA16F, g.RGBA, g.HALF_FLOAT, g.LINEAR);
  const aux = data(flip(await load('aux.f32', Float32Array), 4), g.RGBA32F, g.RGBA, g.FLOAT, g.NEAREST);
  const kind = data(flip(await load('kind.u8', Uint8Array), 1), g.R8, g.RED, g.UNSIGNED_BYTE, g.NEAREST);
  const NOISE = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
vec3 hx(int c){return vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.;}
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}`;
  const ref = target(1), dirT = target(1);
  // 一、近处的底稿：调子、窗外的天、远近的空气，和每样东西该往哪边下笔
  const A = prog(FULL, `#version 300 es
precision highp float;precision highp int;uniform sampler2D m0,ax,kd;uniform vec3 uRt,uUp;uniform vec2 uR,uVp;uniform float uX,uSat;uniform vec3 uLo,uHi,uAir,uShade;layout(location=0)out vec4 o;layout(location=1)out vec4 d;${NOISE}
vec3 tone(vec3 x){x=max(x,0.)*uX;x=x*(1.+x*.06)/(1.+x*.62);x=pow(x,vec3(1./2.2));float l=lu(x);x=mix(vec3(l),x,uSat);x+=uShade*(1.-smoothstep(.0,.55,l));return x*.93+vec3(.050,.045,.046);}
vec3 sky(vec2 u,out float m){float k=clamp(u.y,0.,1.);vec3 c=mix(uLo,uHi,smoothstep(.2,1.,k));vec2 q=vec2(u.x*3.4,u.y*7.);vec2 w=vec2(fbm(q+2.),fbm(q+9.));float f=fbm(q+w*1.4),f2=fbm(q+w*1.4+vec2(.14,-.16));m=smoothstep(.44,.62,f);return mix(c,mix(uHi,vec3(.98,.94,.87),smoothstep(-.06,.10,f-f2)),m*.55);}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec4 l=texture(m0,uv),x=texture(ax,uv);float K=floor(texture(kd,uv).r*255.+.5),al=clamp(l.a,0.,1.),m;
 vec3 s=sky(uv,m),c=tone(l.rgb/max(al,.001));float dist=al>.02?x.w:1e4;
 float hz=1.-exp(-max(dist-2.6,0.)/16.);c=mix(c,uAir,hz*.20);
 o=vec4(mix(s,c,al),1.);if(al<.5)K=0.;
 vec3 n=normalize(x.xyz+vec3(0,0,1e-4)),ct=normalize(cross(vec3(0,0,1),n)+1e-5),sl=normalize(cross(n,ct)+1e-5);vec2 pc=vec2(dot(ct,uRt),dot(ct,uUp)),ps=vec2(dot(sl,uRt),dot(sl,uUp));
 float n0=fbm(uv*vec2(13.,7.)*1.6),n1=vn(uv*vec2(13.,7.)*11.);vec2 e=vec2(1,0);float det=0.;
 if(K==0.){float q=(n0-.5)*2.2;e=vec2(cos(q),sin(q));det=.06;}
 else if(K==1.){e=length(ps)>.25?normalize(ps):vec2(0,1);float q=(n0-.5)*2.6+.5;e=mat2(cos(q),sin(q),-sin(q),cos(q))*e;det=n0>.52?.17:.25;}
 else if(K==2.){float q=(n0-.5)*1.1;e=vec2(cos(q),sin(q));det=.24;}
 else if(K==3.){float q=n1*3.14;e=normalize(mix(normalize(ps+1e-4),vec2(cos(q),sin(q)),dist>4.?.6:.25)+1e-4);det=dist>4.?mix(.34,.12,smoothstep(4.,16.,dist)):.94;}
 else if(K==4.){e=abs(n.z)>.6?normalize(pc+1e-4):n1>.35?normalize(ps+1e-4):normalize(pc+1e-4);det=dist>4.?.5:.78;}
 else if(K==5.){e=vec2(1.,(n0-.5)*.10);det=.36;}
 else if(K==6.){e=normalize(pc+1e-4);det=1.;}
 else if(K==7.){e=normalize(uv*uR-uVp*uR+vec2(0,1e-3));det=n1>.55?.30:.40;}
 e=normalize(e);d=vec4(e.x*e.x-e.y*e.y,2.*e.x*e.y,det,(K==1.?0.:K==6.?4.:K)/16.);}`);
  g.viewport(0, 0, W, H);
  g.bindFramebuffer(g.FRAMEBUFFER, fbo(ref, dirT));
  bind(A, { uRt: meta.right, uUp: meta.up, uVp: meta.vp, uR: [W, H], uX: 1.16, uSat: 1.08, uLo: [.93, .91, .84], uHi: [.72, .79, .82], uAir: [.80, .82, .83], uShade: [.012, .010, .034], ...mood }, { m0: lit, ax: aux, kd: kind });
  g.enable(g.SCISSOR_TEST);for (let y = 0; y < H; y += 128) { g.scissor(0, y, W, 128); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); }g.disable(g.SCISSOR_TEST);
  mips(ref);
  // 二、走向顺着明暗的边
  const field = target(0);
  const B = prog(FULL, `#version 300 es
precision highp float;uniform sampler2D r,x;uniform vec2 uR;out vec4 o;float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec2 u=gl_FragCoord.xy/uR;vec4 a=textureLod(x,u,0.);vec2 J=vec2(0);float tot=0.;float R=mix(3.2,1.3,a.b);
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 p=u+vec2(i,j)*R/uR;vec2 e=vec2(1.4)/uR;float l=log2(R);
  vec3 dx=textureLod(r,p+vec2(e.x,0),l).rgb-textureLod(r,p-vec2(e.x,0),l).rgb,dy=textureLod(r,p+vec2(0,e.y),l).rgb-textureLod(r,p-vec2(0,e.y),l).rgb;
  float w=exp(-float(i*i+j*j)*.25);float E=dot(dx,dx),F=dot(dx,dy),G=dot(dy,dy);J+=w*vec2(G-E,-2.*F);tot+=w*(E+G);}
 float st=length(J)/(tot+1e-6),m=smoothstep(.004,.05,sqrt(tot/8.))*smoothstep(.35,.8,st);float K=floor(a.a*16.+.5);if(K==3.)m*=.35;if(K==0.)m*=.45;if(K==1.)m*=.85;
 // 东西的边上和日影的边上，允许小笔来收，墙就不会长毛
 float near=0.,lit=0.;vec3 c0=textureLod(r,u,1.).rgb;for(int i=0;i<8;i++){float t=float(i)*.7854;vec2 p=u+vec2(cos(t),sin(t))*uR.y*.0075/uR;if(abs(floor(textureLod(x,p,0.).a*16.+.5)-K)>.5)near=1.;lit=max(lit,abs(lu(textureLod(r,p,1.).rgb-c0)));}
 float det=max(a.b,max(near*.66,.50*smoothstep(.05,.14,lit)));
 vec2 e=mix(a.rg,normalize(J+1e-7),m);o=vec4(normalize(e+1e-6),det,a.a);}`);
  g.bindFramebuffer(g.FRAMEBUFFER, fbo(field));bind(B, { uR: [W, H] }, { r: ref, x: dirT });g.drawArrays(g.TRIANGLES, 0, 3);
  // 三、底色
  const col = target(1), hgt = target(0), snap = target(1);
  const fp = fbo(col, hgt), fs = fbo(snap);
  const U0 = prog(FULL, `#version 300 es
precision highp float;uniform sampler2D r;uniform vec2 uR;layout(location=0)out vec4 o;layout(location=1)out vec4 a;void main(){vec2 u=gl_FragCoord.xy/uR;vec3 c=textureLod(r,u,4.5).rgb;o=vec4(mix(c,vec3(.74,.60,.48),.26),1);a=vec4(.3,0,0,1);}`);
  g.bindFramebuffer(g.FRAMEBUFFER, fp);bind(U0, { uR: [W, H] }, { r: ref });g.drawArrays(g.TRIANGLES, 0, 3);
  // 四、一层层下笔，从大到小；只在还不像的地方再补
  const SEG = 9;
  const S = prog(`#version 300 es
precision highp float;precision highp int;uniform vec2 uR;uniform float uMinDet,uL,uW,uLen,uGain,uBase,uSeed,uCols,uRows,uMaxDet,uTol,uK,uStep,uRep;uniform sampler2D r,x,s;out vec2 q;out vec3 k;flat out vec4 sd;flat out vec3 sz;
float hh(uint n){n=(n^61u)^(n>>16);n*=9u;n^=n>>4;n*=0x27d4eb2du;n^=n>>15;return float(n)/4294967296.;}
void main(){uint N=uint(uCols*uRows),i=uint(gl_InstanceID);{uint aa=i,bb=uint(uStep),acc=0u;aa%=N;for(int z=0;z<20;z++){if((bb&1u)==1u)acc=(acc+aa)%N;aa=(aa*2u)%N;bb>>=1;}i=acc;}uint id=i+uint(uRep)*15485863u+uint(uL)*7919u*131u+uint(uSeed)*104729u;
 float j1=hh(id*3u+1u),j2=hh(id*3u+2u),s1=hh(id+91u),s2=hh(id+177u),s3=hh(id+311u),s4=hh(id+733u);
 vec2 cell=vec2(float(i%uint(uCols)),float(i/uint(uCols)));vec2 p=(cell+vec2(j1,j2)*1.6-.3)/vec2(uCols,uRows)*uR;vec2 c0=p;gl_Position=vec4(9,9,9,1);sz=vec3(0);sd=vec4(0);k=vec3(0);q=vec2(0);
 vec2 t=p/uR;vec4 a=textureLod(x,t,0.);float K=floor(a.a*16.+.5);if(a.b>uMaxDet||a.b<uMinDet)return;
 float lod=max(log2(uW)-1.1,0.);vec3 c=textureLod(r,t,lod).rgb;vec3 dd=textureLod(r,t,max(lod-.6,0.)).rgb-textureLod(s,t,max(lod-.2,0.)).rgb;float err=length(dd);
 float fine=uW<14.?1.:0.;float tiny=uW<6.?1.:0.;float calm=mix(1.,mix(.03,1.,smoothstep(.08,.62,a.b)),smoothstep(26.,9.,uW));
 float keep=uBase*(K==0.?.9:1.)*mix(1.,.55,fine*step(K,1.5))+uGain*err*calm;if(s4>keep)return;
 float lm=K==0.?1.5:K==1.?1.7:K==3.?.42:K==2.?.85:K==5.?.95:.75;float len=uLen*lm*(.55+.9*s2),w=uW*(.6+.75*s3)*(K==3.?1.1:1.);
 int row=gl_VertexID/2;float side=float(gl_VertexID%2)*2.-1.;float u=float(row)/${SEG}.;float tt=(u-.5)*2.;float sg=sign(tt+1e-6);int n=int(ceil(abs(tt)*4.5));float stp=len*.5*abs(tt)/float(max(n,1));
 float base=.5*atan(a.y,a.x)+(s1-.5)*(K==0.?.34:K==1.?.05:K==3.?1.2:.32);vec2 dir=vec2(cos(base),sin(base))*sg,nd=dir;float cut=1.;
 for(int m=0;m<n;m++){vec2 np=p+dir*stp;vec4 b=textureLod(x,np/uR,0.);float an=.5*atan(b.y,b.x)+(s1-.5)*(K==0.?.34:K==1.?.05:K==3.?1.2:.32);nd=vec2(cos(an),sin(an));if(dot(nd,dir)<0.)nd=-nd;
  float df=length(textureLod(r,np/uR,max(lod-.4,0.)).rgb-c);if(df>uTol||floor(b.a*16.+.5)!=K&&df>uTol*.45){cut=0.;break;}p=np;dir=normalize(mix(dir,nd,.65));}
 vec2 nr=vec2(-dir.y,dir.x)*sg;p+=nr*side*w*.5*1.08;gl_Position=vec4(p/uR*2.-1.,0,1);q=vec2(tt,side*1.08);
 float L=dot(c,vec3(.3,.59,.11));float va=K==0.?.5:K==3.?1.3:K==2.?1.25:K==5.?.85:.85;
 c+=(s3-.5)*.050*va;c+=mix(vec3(-.016,-.003,.026),vec3(.024,.008,-.020),clamp(s1*1.3-.15,0.,1.))*va*.9;if(K==2.||K==3.)c+=(vec3(s2,s4/max(keep,.01),s1)-.5)*vec3(.05,.035,.03);
 // 稍微多走一点，像把没调匀的颜色按上去
 c+=dd*(K<1.5?.10:.22)*clamp(1.-uW/60.,.0,1.);k=c;sd=vec4(s1,s2,s3,hh(id+997u));sz=vec3(len,w,K);}`, `#version 300 es
precision highp float;in vec2 q;in vec3 k;flat in vec4 sd;flat in vec3 sz;uniform float uA;layout(location=0)out vec4 o;layout(location=1)out vec4 a;${NOISE}
void main(){float len=sz.x,w=sz.y;float vv=q.y*w*.5,uu=q.x*len*.5;
 // 猪鬃：横向很细，纵向拖得很长
 float bw=mix(1.5,3.1,smoothstep(12.,80.,w));float b1=vn(vec2(vv/bw+sd.x*91.,uu/170.+sd.y*17.)),b2=vn(vec2(vv/(bw*2.7)+sd.z*57.,uu/240.+sd.x*31.)),b3=vn(vec2(vv/(bw*.62)+sd.w*77.,uu/60.));float b=b1*.44+b2*.40+b3*.16;float hair=mix(.25,1.,smoothstep(5.,22.,w))*mix(.35,1.25,sd.y);b=.5+(b-.5)*hair;
 float load=.86-.62*smoothstep(-.25,1.05,q.x*(sd.w>.5?1.:-1.))-.10*sd.y;float dry=smoothstep(load-.02,load-.30,b*.92);
 float ends=1.-smoothstep(.80,1.,abs(q.x)+.30*(b2-.5));float ed=1.-smoothstep(1.-min(1.6/w*2.,.55),1.02,abs(q.y)+.22*(b1-.5)*min(1.,6./w));
 float al=ends*ed*mix(1.,dry,smoothstep(3.,9.,w));al*=uA*mix(1.,.86,sd.z);if(sz.z<.5)al*=.62;else if(sz.z<1.5)al*=.80;if(al<.015)discard;
 vec3 c=k*(1.+(b-.5)*(sz.z<1.5?.10:.13));o=vec4(c,al);float rim=smoothstep(.55,.9,abs(q.y))*(1.-smoothstep(.9,1.05,abs(q.y)));a=vec4(.22+.62*b+.16*rim,0,0,al*.9);}`);
  const scale = H / 1400;
  // 宽、长、铺几遍、底量、补量、最多细到哪类、出格容忍、浓度
  // 松的一张只有前三层大笔。细的一张在同样三层上面接着画，小笔只留给手边的东西，窗外停在中号笔。
  const LOOSE = [[150, 760, 2.0, 1, 0, 9, .55, .92], [96, 460, 2.2, .70, 1.2, 9, .34, .90], [60, 250, 1.8, .30, 1.6, 9, .24, .90]];
  const layers = loose ? LOOSE
    : [...LOOSE, [38, 200, 2.2, .10, 6, 9, .15, .92], [22, 120, 2.6, .05, 8, 9, .13, .93], [12, 64, 2.8, .02, 9, 9, .12, .94], [6.5, 34, 3., .0, 9.5, 9, .11, .95], [3.6, 19, 3., .0, 10, 9, .10, .96], [2.3, 12, 2., .0, 10, 9, .08, .96]];
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
  const copy = prog(FULL, `#version 300 es
precision highp float;uniform sampler2D r;uniform vec2 uR;out vec4 o;void main(){o=textureLod(r,gl_FragCoord.xy/uR,0.);}`);
  for (let i = 0; i < layers.length; i++) {
    const [bw0, bl0, cov, base, gain, md, tol, op] = layers[i], sc = Math.max(scale, .55), bw = Math.max(bw0 * sc, 1.6), bl = bl0 * sc;
    g.disable(g.BLEND);g.bindFramebuffer(g.FRAMEBUFFER, fs);bind(copy, { uR: [W, H] }, { r: col });g.drawArrays(g.TRIANGLES, 0, 3);mips(snap);g.enable(g.BLEND);
    const cw = Math.max(bl * .42, bw * .8), ch = bw * .8;const cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);const n = Math.round(cols * rows * cov);
    g.bindFramebuffer(g.FRAMEBUFFER, fp);bind(S, { uR: [W, H], uL: i, uW: bw, uLen: bl, uGain: gain * keep, uBase: base, uSeed: seed, uCols: cols, uRows: rows, uMaxDet: md, uMinDet: i === layers.length - 1 && !loose ? .9 : 0, uTol: tol, uA: op }, { r: ref, x: field, s: snap });
    const N = cols * rows, gcd = (a, b) => (b ? gcd(b, a % b) : a);let step = Math.round(N * .6180339) | 1;while (gcd(step, N) > 1 || step > 1048575) step = step > 1048575 ? (step % 1048573) | 1 : step + 2;
    g.uniform1f(g.getUniformLocation(S, 'uStep'), step);
    for (let k = 0; k < cov; k++) {g.uniform1f(g.getUniformLocation(S, 'uRep'), k); const m = Math.min(cols * rows, n - k * cols * rows); if (m > 0) g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (SEG + 1) * 2, m); g.finish(); }
  }
  g.disable(g.BLEND);
  // 五、颜料的厚薄、画布的底纹、一层薄薄的旧
  const F = prog(FULL, `#version 300 es
precision highp float;uniform sampler2D r,x,f;uniform vec2 uR;uniform float uS;out vec4 o;${NOISE}
void main(){vec2 p=gl_FragCoord.xy,u=p/uR,e=1./uR;vec3 c=textureLod(r,u,0.).rgb;float K=floor(texture(f,u).a*16.+.5);
 float z=texture(x,u+vec2(-e.x,e.y)*.9).r-texture(x,u+vec2(e.x,-e.y)*.9).r,z2=texture(x,u+vec2(-e.x,e.y)*2.6).r-texture(x,u+vec2(e.x,-e.y)*2.6).r;float l=z*.62+z2*.38;
 float grain=vn(p/uS/1.7)*.5+vn(p/uS/3.6+7.)*.5-.5;c*=1.+clamp(l*.20,-.085,.095)+grain*.030;c+=max(l-.10,0.)*.10;
 float L=lu(c);c=mix(vec3(L),c,.94);c=mix(c,vec3(.955,.905,.82),.10);o=vec4(c,1);}`);
  g.bindFramebuffer(g.FRAMEBUFFER, null);
  if (show === 'ref') bind(copy, { uR: [W, H] }, { r: ref });
  else bind(F, { uR: [W, H], uS: Math.max(scale, .55) }, { r: col, x: hgt, f: field });
  g.drawArrays(g.TRIANGLES, 0, 3);const er = g.getError();if (er) console.log('GL', er);
  return c.toDataURL('image/png');
};
