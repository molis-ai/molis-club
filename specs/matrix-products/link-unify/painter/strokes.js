// tile：长卷太宽，一次放不进显存，就一段一段画。笔按整幅的坐标下，段与段之间接得上。
window.paint = async ({ meta, W: GW, H, hour, seed, show = '', keep = 1, tile = [0, GW], sun = 1 }) => {
  const [X0, W] = tile;
  const c = document.createElement('canvas');c.width = W;c.height = H;
  const g = c.getContext('webgl2', { preserveDrawingBuffer: true, alpha: false, antialias: false });
  g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
  const load = async (n, T) => new T(await (await fetch('/' + n)).arrayBuffer());
  const { w, h, u, v } = meta;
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
  const hours = {}; for (const k of meta.hours) hours[k] = data(flip(await load(k + '.f16', Uint16Array), 4), g.RGBA16F, g.RGBA, g.HALF_FLOAT, g.LINEAR);
  const pick = (k) => hours[k] || hours[meta.hours[0]];
  const aux = data(flip(await load('aux.f32', Float32Array), 4), g.RGBA32F, g.RGBA, g.FLOAT, g.NEAREST);
  const kind = data(flip(await load('kind.u8', Uint8Array), 1), g.R8, g.RED, g.UNSIGNED_BYTE, g.NEAREST);
  const NOISE = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
vec3 hx(int c){return vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.;}
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}`;
  const at = (x) => u[0] + ((u[1] - u[0]) * x) / GW;
  const view = { uU: [at(X0), at(X0 + W)], uV: v, uR: [W, H], uX: [X0 / GW, W / GW], uSun: sun };
  const ref = target(1), dirT = target(1);
  // 一、把几个时辰的光并成一天，补上天空和空气
  const A = prog(FULL, `#version 300 es
precision highp float;precision highp int;uniform sampler2D m0,m1,m2,ax,kd;uniform vec2 uU,uV,uR,uX;uniform float uH,uSun;layout(location=0)out vec4 o;layout(location=1)out vec4 d;${NOISE}
struct Sky{vec3 top,mid,low,lit,shade;};
Sky mx(Sky a,Sky b,float k){return Sky(mix(a.top,b.top,k),mix(a.mid,b.mid,k),mix(a.low,b.low,k),mix(a.lit,b.lit,k),mix(a.shade,b.shade,k));}
Sky skyAt(float t){
 Sky a=Sky(hx(0xa3b3bd),hx(0xd3d0c2),hx(0xf3ddb8),hx(0xfbe6c4),hx(0xaca7b4));
 Sky b=Sky(hx(0x8fa9b9),hx(0xbccac8),hx(0xeee4ca),hx(0xfaf0d8),hx(0xa3abb6));
 Sky c=Sky(hx(0x98abb5),hx(0xcccabc),hx(0xf2dfb6),hx(0xfce9c0),hx(0xaca8b0));
 Sky e=Sky(hx(0x8f97b4),hx(0xcdb3ae),hx(0xf6cd96),hx(0xfbc79a),hx(0x8f86a3));
 Sky n=Sky(hx(0x232f52),hx(0x3a4670),hx(0x68719a),hx(0x8a95bd),hx(0x2c3558));
 if(t>2.5)return Sky(hx(0x34436a),hx(0x66678f),hx(0xd8997a),hx(0xc78a82),hx(0x42486c));
 if(t<.3)return mx(a,b,smoothstep(0.,.3,t));if(t<.62)return mx(b,c,smoothstep(.3,.62,t));if(t<=1.)return mx(c,e,smoothstep(.62,.95,t));return mx(e,n,clamp(t-1.,0.,1.));}
float sun_u=1.15;
vec3 sky(float a,float v,float t,out float mass,out float tilt){
 Sky S=skyAt(t);float k=clamp(v/.27,0.,1.);vec3 c=mix(mix(S.low,S.mid,smoothstep(0.,.42,k)),S.top,smoothstep(.25,1.,k));
 float dusk=t>2.5?.55:smoothstep(.70,1.,t)*step(t,1.01);vec2 q=vec2(a-sun_u,v-.028);float sd=length(q*vec2(.62,1.3));c=mix(c,hx(0xffe6b0),dusk*exp(-sd*sd*42.)*.85*mix(.45,1.,uSun));if(t<1.01)c=mix(c,hx(0xfff3cf),uSun*dusk*smoothstep(.0175,.0145,length(q)));
 // 高云：一层铺开的云，按透视往天边收
 vec2 P=vec2(sin(a),cos(a))/(v+.055);vec2 wv=P*mat2(.86,.51,-.51,.86);vec2 w=vec2(wv.x*.34,wv.y*.95);
 vec2 wp=vec2(fbm(w*.8+3.),fbm(w*.8+8.));float r=fbm(w+wp*1.5);vec2 L=vec2(-.10,.08);float r2=fbm(w+L+wp*1.5);
 float cov=mix(.50,.455,smoothstep(.2,.9,k))+.05*sin(a*2.3+1.)-.03*dusk;mass=smoothstep(cov,cov+.15,r)*smoothstep(.0,.10,v);
 float lit=smoothstep(-.09,.10,r2-r+.02);vec3 cl=mix(S.shade,S.lit,clamp(lit*.75+.25*(1.-mass)+dusk*.12,0.,1.));cl=mix(cl,mix(S.mid,S.lit,.4),.28);c=mix(c,cl,mass*mix(.72,.86,dusk));
 // 天边的积云
 float cb=fbm(vec2(a*7.+2.,v*17.))+.35*fbm(vec2(a*19.,v*40.));float env=.24*smoothstep(.42,.75,vn(vec2(a*2.1+4.3,1.)))+.02;float cu=smoothstep(.0,.10,cb*.62-.26-(v-env*.55)*4.2)*smoothstep(-.005,.03,v);
 float cb2=fbm(vec2(a*7.+2.-.16,v*17.+.30))+.35*fbm(vec2(a*19.-.3,v*40.+.6));float cl2=smoothstep(-.16,.16,cb-cb2);vec3 cc=mix(mix(S.shade,S.low,.35),S.lit,cl2);c=mix(c,mix(cc,S.low,.35*(1.-smoothstep(0.,.12,v))),cu*.72);mass=max(mass,cu);
 tilt=.25*(wp.x-.5)*2.-.10*sin(a*1.7);
 if(t>1.5){vec2 z=vec2(a,v)*230.,zi=floor(z),zf=fract(z)-.5-(vec2(h2(zi+3.),h2(zi+8.))-.5)*.6;c+=step(.985,h2(zi))*.5*smoothstep(.10,.05,length(zf))*smoothstep(.04,.14,v)*(1.-mass);}
 return c;}
vec3 tone(vec3 x){x=max(x,0.);x*=1.04;x=x*(1.+x*.06)/(1.+x*.62);x=pow(x,vec3(1./2.2));float l=lu(x);x=mix(vec3(l),x,1.02);x=mix(x,x+vec3(.020,.004,.034)*(1.-smoothstep(.0,.5,l)),1.);return x*.93+vec3(.052,.046,.050);}
void main(){vec2 uv=gl_FragCoord.xy/uR;float a=mix(uU.x,uU.y,uv.x),v=mix(uV.x,uV.y,uv.y);
 float t=clamp((a+1.18)/2.36,0.,1.);float w1=smoothstep(.12,.36,t),w2=smoothstep(.66,.90,t);if(uH>0.){t=uH==1.?.08:uH==2.?.42:uH==3.?.97:uH==5.?3.:2.;}
 vec2 ut=vec2(uX.x+uv.x*uX.y,uv.y);vec4 c0=texture(m0,ut),c1=texture(m1,ut),c2=texture(m2,ut);vec4 l=uH>0.?c0:mix(mix(c0,c1,w1),c2,w2);
 vec4 x=texture(ax,ut);float kk=floor(texture(kd,ut).r*255.+.5);float al=clamp(l.a,0.,1.);
 float mass,tilt;vec3 s=sky(a,v,t,mass,tilt);Sky S=skyAt(t);
 float dist=al>.02?x.w:6e4;vec3 lr=l.rgb/max(al,.001);if(kk==1.){float rp=vn(vec2(a*90.,v*900.))*.6+vn(vec2(a*260.,v*1500.))*.4;vec3 mxl=vec3(1.05,.66,.36)*mix(.42,2.2,smoothstep(.34,.72,rp));if(uH>=4.)mxl*=.34;lr=min(lr,mxl);}else if(kk!=4.&&kk!=7.)lr=min(lr,vec3(1.5,1.25,.95)*(uH>=4.?.22:t>.8?.62:3.));vec2 wp0=vec2(sin(a),cos(a))*dist;if(kk!=1.&&al>.5){vec2 q1=vec2((a+.565)/.17,(dist-360.)/130.),q2=vec2((a+1.02)/.10,(dist-98.)/16.),q3=vec2((a-.03)/.42,(dist-300.)/80.),q4=vec2((a-.62)/.09,(dist-122.)/22.);float key=exp(-dot(q1,q1))+exp(-dot(q2,q2))+exp(-dot(q3,q3))+exp(-dot(q4,q4));float cs=smoothstep(.36,.56,key*.4+fbm(wp0*mix(.0085,.00042,smoothstep(600.,3500.,dist))+3.));lr*=mix(vec3(.60,.66,.80),vec3(1.12,1.07,1.),cs);}vec3 c=tone(lr);
 float hz=1.-exp(-pow(dist/7600.,.90));vec3 air=mix(S.low,S.mid,.42);if(kk==1.)hz=1.-exp(-dist/7000.);c=mix(c,air,hz*.93);
 // 近处压一点影子色，远处偏冷，拉开前后
 c=mix(c,c*vec3(.97,.985,1.03)+vec3(.0,.004,.012),smoothstep(300.,2500.,dist)*(1.-smoothstep(5e3,2e4,dist)));
 if(kk==2.&&dist<95.){vec2 fg=floor(vec2(a,v)*vec2(900.,1050.));c=mix(c,c*vec3(.78,.80,.74),smoothstep(66.,28.,dist)*.75);float fl=step(.978,h2(fg))*smoothstep(.52,.72,vn(vec2(a*17.,v*44.)))*smoothstep(24.,34.,dist);c=mix(c,h2(fg+9.)<.5?hx(0xe6d3b0):h2(fg+3.)<.55?hx(0xcf8d66):hx(0xa99bb8),fl*.52*(t>1.5?.3:1.));}
 o=vec4(mix(s,c,al),1.);
 // 笔的走向
 float K=al<.5?0.:kk;vec3 n=normalize(x.xyz+vec3(0,0,1e-4));vec3 rt=vec3(cos(a),-sin(a),0),fw=vec3(sin(a),cos(a),0);
 vec3 ct=normalize(cross(vec3(0,0,1),n)+1e-5),sl=normalize(cross(n,ct)+1e-5);vec2 pc=vec2(dot(ct,rt),ct.z-v*dot(ct,fw)),ps=vec2(dot(sl,rt),sl.z-v*dot(sl,fw));
 float n0=fbm(vec2(a*9.,v*14.)),n1=vn(vec2(a*60.,v*90.));vec2 e=vec2(1,0);float det=.0;
 if(K==0.){float q=tilt+(n0-.5)*1.1*smoothstep(.02,.2,v);e=vec2(cos(q),sin(q));det=.0+.12*mass;}
 else if(K==1.){float q=(n1-.5)*.10;e=vec2(cos(q),sin(q));det=.12;}
 else if(K==2.){if(dist<62.){float q=1.35+(n0-.5)*1.6+(n1-.5)*.6;e=vec2(cos(q),sin(q));}else e=mix(normalize(pc+1e-4),normalize(ps+1e-4),step(.80,n1));det=.32;}
 else if(K==3.){float q=.9+(n1-.5)*2.6;e=vec2(cos(q),sin(q));det=.55;}
 else if(K==5.){e=n1>.34?normalize(ps+1e-4):normalize(pc+1e-4);det=.28;}
 else if(K==4.||K==9.||K==7.||K==8.){e=abs(n.z)>.4?normalize(ps+1e-4):vec2(0,1);if(K==7.)e=vec2(1,0);det=K==9.?.72:1.;}
 e=normalize(e);d=vec4(e.x*e.x-e.y*e.y,2.*e.x*e.y,det,K/16.);}`);
  g.viewport(0, 0, W, H);
  const HN = { scroll: 0, morning: 1, day: 2, dusk: 3, night: 4, blue: 5 }[hour];
  g.bindFramebuffer(g.FRAMEBUFFER, fbo(ref, dirT));
  bind(A, { ...view, uH: HN }, { m0: HN ? pick(hour) : pick('morning'), m1: pick('day'), m2: pick('dusk'), ax: aux, kd: kind });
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
 float st=length(J)/(tot+1e-6),m=smoothstep(.004,.05,sqrt(tot/8.))*smoothstep(.35,.8,st);float K=floor(a.a*16.+.5);if(K==3.)m*=.35;if(K==0.)m*=.45;if(K==1.)m*=.25;
 vec2 e=mix(a.rg,normalize(J+1e-7),m);o=vec4(normalize(e+1e-6),a.b,a.a);}`);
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
precision highp float;precision highp int;uniform vec2 uR;uniform float uG,uX0,uL,uW,uLen,uGain,uBase,uSeed,uCols,uRows,uMaxDet,uTol,uK,uStep,uRep;uniform sampler2D r,x,s;out vec2 q;out vec3 k;flat out vec4 sd;flat out vec3 sz;
float hh(uint n){n=(n^61u)^(n>>16);n*=9u;n^=n>>4;n*=0x27d4eb2du;n^=n>>15;return float(n)/4294967296.;}
void main(){uint N=uint(uCols*uRows),i=uint(gl_InstanceID);{uint aa=i,bb=uint(uStep),acc=0u;aa%=N;for(int z=0;z<20;z++){if((bb&1u)==1u)acc=(acc+aa)%N;aa=(aa*2u)%N;bb>>=1;}i=acc;}uint id=i+uint(uRep)*15485863u+uint(uL)*7919u*131u+uint(uSeed)*104729u;
 float j1=hh(id*3u+1u),j2=hh(id*3u+2u),s1=hh(id+91u),s2=hh(id+177u),s3=hh(id+311u),s4=hh(id+733u);
 vec2 cell=vec2(float(i%uint(uCols)),float(i/uint(uCols)));vec2 p=(cell+vec2(j1,j2)*1.6-.3)/vec2(uCols,uRows)*vec2(uG,uR.y);p.x-=uX0;gl_Position=vec4(9,9,9,1);sz=vec3(0);sd=vec4(0);k=vec3(0);q=vec2(0);
 if(p.x<-40.||p.x>uR.x+40.)return;vec2 t=p/uR;vec4 a=textureLod(x,t,0.);float K=floor(a.a*16.+.5);if(a.b>uMaxDet)return;
 float lod=max(log2(uW)-1.1,0.);vec3 c=textureLod(r,t,lod).rgb;vec3 dd=textureLod(r,t,max(lod-.6,0.)).rgb-textureLod(s,t,max(lod-.2,0.)).rgb;float err=length(dd);
 float fine=uW<14.?1.:0.;float tiny=uW<6.?1.:0.;float calm=K==0.?mix(1.,.10,fine):K==1.?mix(1.,.38,fine):K==2.?mix(1.,.34,tiny):K==5.?mix(1.,.22,tiny)*mix(1.,.7,fine):K==3.?mix(1.,.5,tiny):K==9.?mix(1.,.6,tiny):1.;
 float keep=uBase*(K==0.?.9:1.)*mix(1.,.55,fine*step(K,1.5))+uGain*err*calm;if(s4>keep)return;
 float lm=K==0.?1.5:K==1.?1.7:K==3.?.42:K==2.?.85:K==5.?.95:.75;float len=uLen*lm*(.55+.9*s2),w=uW*(.6+.75*s3)*(K==3.?1.1:1.);
 int row=gl_VertexID/2;float side=float(gl_VertexID%2)*2.-1.;float u=float(row)/${SEG}.;float tt=(u-.5)*2.;float sg=sign(tt+1e-6);int n=int(ceil(abs(tt)*4.5));float stp=len*.5*abs(tt)/float(max(n,1));
 float base=.5*atan(a.y,a.x)+(s1-.5)*(K==0.?.34:K==1.?.05:K==3.?1.2:.32);vec2 dir=vec2(cos(base),sin(base))*sg,nd=dir;float cut=1.;
 for(int m=0;m<n;m++){vec2 np=p+dir*stp;vec4 b=textureLod(x,np/uR,0.);float an=.5*atan(b.y,b.x)+(s1-.5)*(K==0.?.34:K==1.?.05:K==3.?1.2:.32);nd=vec2(cos(an),sin(an));if(dot(nd,dir)<0.)nd=-nd;
  float df=length(textureLod(r,np/uR,max(lod-.4,0.)).rgb-c);if(df>uTol||floor(b.a*16.+.5)!=K&&df>uTol*.45){cut=0.;break;}p=np;dir=normalize(mix(dir,nd,.65));}
 vec2 nr=vec2(-dir.y,dir.x)*sg;p+=nr*side*w*.5*1.08;gl_Position=vec4(p/uR*2.-1.,0,1);q=vec2(tt,side*1.08);
 float L=dot(c,vec3(.3,.59,.11));float va=K==0.?.42:K==1.?.85:K==3.?1.9:K==2.?1.7:K==5.?1.15:K==9.?1.1:K==4.?1.0:.55;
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
  const layers = [[92, 620, 2.2, 1, 0, .20, .16, .85], [48, 420, 2.2, .85, 3, .30, .15, .85], [25, 250, 2.4, .45, 5, .34, .13, .88], [14, 120, 2.6, .20, 7, .74, .12, .90], [7.5, 58, 2.8, .10, 9, 9, .11, .92], [4.2, 30, 3., .03, 10, 9, .10, .94], [2.5, 17, 3.2, .0, 11, 9, .09, .95], [2.0, 11, 2.4, .0, 10, 9, .08, .95]];
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
  const copy = prog(FULL, `#version 300 es
precision highp float;uniform sampler2D r;uniform vec2 uR;out vec4 o;void main(){o=textureLod(r,gl_FragCoord.xy/uR,0.);}`);
  for (let i = 0; i < layers.length; i++) {
    const [wide, long, cov, base, gain, md, tol, op] = layers[i];const sc = Math.max(scale, .55);const bw = Math.max(wide * sc, 1.6), bl = long * sc;
    g.disable(g.BLEND);g.bindFramebuffer(g.FRAMEBUFFER, fs);bind(copy, { uR: [W, H] }, { r: col });g.drawArrays(g.TRIANGLES, 0, 3);mips(snap);g.enable(g.BLEND);
    const cw = Math.max(bl * .42, bw * .8), ch = bw * .8;const cols = Math.ceil(GW / cw), rows = Math.ceil(H / ch);const n = Math.round(cols * rows * cov);
    g.bindFramebuffer(g.FRAMEBUFFER, fp);bind(S, { uR: [W, H], uG: GW, uX0: X0, uL: i, uW: bw, uLen: bl, uGain: gain * keep, uBase: base, uSeed: seed, uCols: cols, uRows: rows, uMaxDet: md, uTol: tol, uA: op }, { r: ref, x: field, s: snap });
    const N = cols * rows, gcd = (a, b) => (b ? gcd(b, a % b) : a);let step = Math.round(N * .6180339) | 1;while (gcd(step, N) > 1 || step > 1048575) step = step > 1048575 ? (step % 1048573) | 1 : step + 2;
    g.uniform1f(g.getUniformLocation(S, 'uStep'), step);
    for (let k = 0; k < cov; k++) {g.uniform1f(g.getUniformLocation(S, 'uRep'), k); const m = Math.min(cols * rows, n - k * cols * rows); if (m > 0) g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (SEG + 1) * 2, m); g.finish(); }
  }
  g.disable(g.BLEND);
  // 五、颜料的厚薄、画布的底纹、一层薄薄的旧
  const F = prog(FULL, `#version 300 es
precision highp float;uniform sampler2D r,x,f;uniform vec2 uR;uniform float uS,uX0;out vec4 o;${NOISE}
void main(){vec2 p=gl_FragCoord.xy,u=p/uR,e=1./uR;vec3 c=textureLod(r,u,0.).rgb;float K=floor(texture(f,u).a*16.+.5);
 float z=texture(x,u+vec2(-e.x,e.y)*.9).r-texture(x,u+vec2(e.x,-e.y)*.9).r,z2=texture(x,u+vec2(-e.x,e.y)*2.6).r-texture(x,u+vec2(e.x,-e.y)*2.6).r;float l=z*.62+z2*.38;
 vec2 pg=p+vec2(uX0,0.);float grain=vn(pg/uS/1.7)*.5+vn(pg/uS/3.6+7.)*.5-.5;c*=1.+clamp(l*.20,-.085,.095)+grain*.030;c+=max(l-.10,0.)*.10;
 float L=lu(c);c=mix(vec3(L),c,.94);c=mix(c,vec3(.955,.905,.82),.10);o=vec4(c,1);}`);
  g.bindFramebuffer(g.FRAMEBUFFER, null);
  // 天空的形状，白的是天。页面用它把会动的太阳挡在山、树、房子后面
  const M = show === 'mask' && prog(FULL, `#version 300 es
precision highp float;uniform sampler2D f;uniform vec2 uR;out vec4 o;void main(){float s=0.;for(int i=0;i<9;i++){vec2 d=vec2(float(i%3)-1.,float(i/3)-1.)*.8;s+=step(texture(f,(gl_FragCoord.xy+d)/uR).a*16.,.5);}o=vec4(vec3(s/9.),1);}`);
  if (M) bind(M, { uR: [W, H] }, { f: field });
  else if (show === 'ref') bind(copy, { uR: [W, H] }, { r: ref });
  else bind(F, { uR: [W, H], uX0: X0, uS: Math.max(scale, .55) }, { r: col, x: hgt, f: field });
  g.drawArrays(g.TRIANGLES, 0, 3);const er = g.getError();if (er) console.log('GL', er);
  return c.toDataURL('image/png');
};
