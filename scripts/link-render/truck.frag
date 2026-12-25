#version 300 es
precision highp float; precision highp int;
#ifndef M
#define M 0.
#endif
#define SH 0.
uniform vec2 uRes; uniform int uFrame; uniform sampler2D uPrev; uniform sampler2D uRoom;
out vec4 o;
uint seed; float rnd(){ seed^=seed<<13; seed^=seed>>17; seed^=seed<<5; return float(seed)*2.3283064365386963e-10; }
const float F=1.113, HZ=.47;
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float slab(vec3 p, vec2 b, float r, float h, float e){ float d=rr(p.xz,b,r); vec2 w=vec2(d+e,abs(p.y)-h+e); return min(max(w.x,w.y),0.)+length(max(w,0.))-e; }
float cyl(vec3 p, float r, float h, float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
// 木头玩具车，侧面开着，看得见货。M=0 车，M=1 一只礼盒。背景透明。
vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }
float wheel(vec3 p, float x){ vec3 q=p-vec3(x,-.118,.0); q.yz=q.zy; vec3 k=vec3(q.x,abs(q.y)-.088,q.z); return cyl(k,.043,.013,.006); }
float hub(vec3 p, float x){ vec3 q=p-vec3(x,-.118,.0); q.yz=q.zy; vec3 k=vec3(q.x,abs(q.y)-.099,q.z); return cyl(k,.014,.006,.004); }
vec2 map(vec3 p){
  vec3 q=p-vec3(0,0,-1.45); float a=-.10; q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz; float b=.0; 
  if(M>.5){ float bx=box(q,vec3(.10),.006); vec2 d=vec2(bx,9.); d=U(d,vec2(min(box(q,vec3(.017,.1022,.1022),.002),box(q,vec3(.1022,.1022,.017),.002)),10.)); 
    vec3 r=q-vec3(0.,.112,0.); r.x=abs(r.x)-.030; float lo=length(vec2(length(r.xy*vec2(.8,1.25))-.022,r.z*.6))-.006; d=U(d,vec2(lo*.7,10.)); return d; }
  vec2 d=vec2(box(q-vec3(-.075,-.088,0),vec3(.232,.012,.092),.004),1.);
  d=U(d,vec2(box(q-vec3(-.300,.022,0),vec3(.007,.104,.092),.003),1.));
  d=U(d,vec2(box(q-vec3(.150,.022,0),vec3(.007,.104,.092),.003),1.));
  d=U(d,vec2(box(q-vec3(-.075,.132,0),vec3(.232,.007,.092),.003),1.));
  d=U(d,vec2(box(q-vec3(-.075,.022,-.086),vec3(.226,.104,.005),.002),2.));
  float cab=box(q-vec3(.232,-.004,0),vec3(.072,.096,.086),.020); cab=max(cab,dot(q-vec3(.300,.040,0),normalize(vec3(.80,.60,0)))); float win=box(q-vec3(.240,.036,.09),vec3(.036,.028,.02),.008); cab=max(cab,-win); d=U(d,vec2(cab,3.));
  d=U(d,vec2(box(q-vec3(.240,.036,.066),vec3(.038,.030,.004),.002),6.));
  d=U(d,vec2(box(q-vec3(.309,-.080,0),vec3(.010,.014,.080),.005),1.)); d=U(d,vec2(length(q-vec3(.303,-.046,.058))-.012,7.));
  d=U(d,vec2(min(wheel(q,-.205),min(wheel(q,.015),wheel(q,.225))),4.)); d=U(d,vec2(min(hub(q,-.205),min(hub(q,.015),hub(q,.225))),5.));
  return d;
}
vec3 nrm(vec3 p){ vec2 e=vec2(.0004,0); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 wood(vec2 p){ float w=.19; float id=floor(p.y/w); p.x+=id*3.7; float y=fract(p.y/w); vec2 q=vec2(p.x*1.5,p.y*22.)+id*9.; float g=fbm(q+fbm(q*vec2(.7,.3))*2.4); float fine=noise(vec2(p.x*30.,p.y*900.)); vec3 c=mix(vec3(.60,.43,.275),vec3(.78,.615,.435),smoothstep(.25,.75,g)); c*=.93+.1*fine; c*=mix(.94,1.05,hash(vec2(id,3.))); c*=mix(.72,1.,smoothstep(0.,.006,min(y,1.-y)*w*2.)); return pow(c,vec3(1.75))*vec3(.98,.93,.86); }
vec3 sky(vec3 p, vec3 d){ float k=smoothstep(-.6,1.,d.y); vec3 c=mix(vec3(.30,.28,.255),vec3(.74,.72,.69),k); c+=vec3(1.,.96,.90)*2.6*smoothstep(.66,.95,dot(d,normalize(vec3(-.70,.42,.58)))); return c; }
bool march(vec3 ro, vec3 rd, out vec3 p, out float id){ float t=.0; for(int i=0;i<150;i++){ p=ro+rd*t; vec2 h=map(p); if(h.x<.00012*(1.+t)){ id=h.y; return true; } t+=h.x*.9; if(t>5.) break; } return false; }
vec3 cosH(vec3 n){ float a=6.2831853*rnd(), z=2.*rnd()-1.; return normalize(n+vec3(sqrt(max(0.,1.-z*z))*vec2(cos(a),sin(a)),z)*.999); }
void main(){
  seed=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uFrame)*26699u|1u; for(int i=0;i<4;i++) rnd();
  vec2 px=gl_FragCoord.xy+vec2(rnd(),rnd())-.5; vec2 uv=vec2(px.x/uRes.x,1.-px.y/uRes.y);
  vec3 dir=vec3((uv.x-.5)/F,-(uv.y-HZ)*(uRes.y/uRes.x)/F,-1.); float la=6.2831853*rnd(); vec2 lens=sqrt(rnd())*.0075*vec2(cos(la),sin(la));
  vec3 focus=dir*1.38; vec3 ro=vec3(lens,0); vec3 rd=normalize(focus-ro);
  vec3 col=vec3(0), thr=vec3(1); float a=0.;
  for(int b=0;b<6;b++){ vec3 p; float id; if(!march(ro,rd,p,id)){ if(b==0) break; col+=thr*sky(ro+rd*max(0.,(-1.68-ro.z)/min(rd.z,-1e-4))*step(rd.z,0.),rd); break; }
    if(b==0) a=1.; vec3 n=nrm(p); if(dot(n,rd)>0.) n=-n;
    vec3 alb=vec3(.8); float rough=1., spec=.0; vec3 f0=vec3(.04); bool metal=false; vec3 em=vec3(0);
    if(id<1.5){ alb=wood(p.xy*1.6+2.)*1.05; rough=.45; spec=1.; f0=vec3(.035); }
    else if(id<2.5){ alb=vec3(.80,.74,.63); rough=.7; spec=1.; }
    else if(id<3.5){ alb=vec3(.63,.175,.05)*(.94+.1*noise(p.xy*vec2(40.,260.))); rough=.32; spec=1.; f0=vec3(.045); }
    else if(id<4.5){ alb=vec3(.050,.046,.042); rough=.45; spec=1.; }
    else if(id<5.5){ alb=wood(p.xy*3.); rough=.4; spec=1.; }
    else if(id<6.5){ alb=vec3(.42,.52,.56); rough=.12; spec=1.; f0=vec3(.06); }
    else if(id<7.5){ alb=vec3(.95,.86,.62); rough=.2; spec=1.; }
    else if(id<9.5){ alb=vec3(.60,.16,.05)*(.96+.06*noise(p.xy*500.)); rough=.75; spec=1.; }
    else { alb=vec3(.86,.74,.52); rough=.35; spec=1.; }
    col+=thr*em;
    vec3 r=reflect(rd,n); r=normalize(r+rough*rough*1.6*(cosH(n)-n*.0)*vec3(1)); if(dot(r,n)<0.) r=reflect(r,n);
    float c=clamp(1.+dot(rd,n),0.,1.); vec3 fr=f0+(1.-f0)*pow(c,5.)*(1.-rough*.7);
    if(metal){ thr*=alb; ro=p+n*.0012; rd=r; }
    else if(spec>.5&&rnd()<max(.08,fr.x)){ thr*=fr/max(.08,fr.x); ro=p+n*.0012; rd=r; }
    else { thr*=alb*(spec>.5?(1.-fr)/(1.-max(.08,fr.x)):vec3(1)); ro=p+n*.0012; vec3 sd=normalize(normalize(vec3(-.55,.42,.72))+.028*cosH(vec3(0,0,1))); float sc=dot(n,sd); vec3 sp; float si; if(sc>0.&&!march(ro,sd,sp,si)) col+=thr*vec3(1.,.90,.76)*.92*sc; rd=cosH(n); }
  }
  col=min(col,vec3(34.));
  vec4 prev=texelFetch(uPrev,ivec2(gl_FragCoord.xy),0); o=prev+vec4(col*a,a);
}
