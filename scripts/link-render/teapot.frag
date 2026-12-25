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
// 一把茶壶。M=0 只出壶（背景透明），M=1 出它落在台面上的影子。
vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float cap(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(ra,rb,h); }
float ell(vec3 p, vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
vec2 map(vec3 p){
  vec3 q=p-vec3(0.,0.,-1.45);
  float body=ell(q-vec3(0,-.02,0),vec3(.150,.118,.150)); body=max(body,-(q.y+.118)); body=max(body,q.y-.082);
  float spout=smin(cap(q,vec3(-.10,-.045,0),vec3(-.185,.018,0),.044,.026),cap(q,vec3(-.185,.018,0),vec3(-.232,.092,0),.026,.0165),.02); body=smin(body,spout,.028);
  float ho=length(q-vec3(-.243,.110,0))-.0125; body=max(body,-ho);
  float foot=max(length(q.xz)-.082,abs(q.y+.119)-.008); body=smin(body,foot,.008);
  vec2 d=vec2(body*.85,4.);
  vec2 l=vec2(length(q.xz),q.y); float lid=ell(q-vec3(0,.079,0),vec3(.079,.026,.079)); lid=max(lid,-(q.y-.0835)); d=U(d,vec2(lid*.8,5.));
  float knob=smin(length(q-vec3(0,.122,0))-.0155,cap(q,vec3(0,.100,0),vec3(0,.115,0),.0075,.0075),.008); d=U(d,vec2(knob,6.));
  vec3 h=q-vec3(.150,.004,0); float ang=atan(h.y,h.x); vec2 hq=vec2(length(h.xy*vec2(1.,.86))-.068,h.z); float hd=length(hq*vec2(1.,.82))-.0118; hd=max(hd,-(h.x+.035)); body=hd; d=U(d,vec2(hd*.85,7.));
  if(M>.5||SH>.5) d=U(d,vec2(p.y+.127,2.));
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
    if(id<2.5){ alb=vec3(.80,.77,.72); }
    else if(id<4.5){ float sp=noise(p.xy*260.)*noise(p.yx*90.+3.); alb=mix(vec3(.30,.42,.40),vec3(.36,.50,.47),noise(p.xy*22.)); alb=mix(alb,vec3(.20,.17,.13),smoothstep(.62,.8,sp)*.55); alb=mix(vec3(.46,.33,.23),alb,smoothstep(-.112,-.098,p.y+.006*sin(p.x*60.))); rough=.16; spec=1.; f0=vec3(.05); }
    else if(id<6.5){ alb=vec3(.33,.46,.44); rough=.16; spec=1.; f0=vec3(.05); }
    else { alb=vec3(.50,.34,.20); rough=.45; spec=1.; }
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
