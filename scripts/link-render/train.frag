#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform int uFrame; uniform sampler2D uPrev; uniform sampler2D uRoom;
out vec4 o;
uint seed; float rnd(){ seed^=seed<<13; seed^=seed>>17; seed^=seed<<5; return float(seed)*2.3283064365386963e-10; }
const float F=1.113, HZ=.47;
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float slab(vec3 p, vec2 b, float r, float h, float e){ float d=rr(p.xz,b,r); vec2 w=vec2(d+e,abs(p.y)-h+e); return min(max(w.x,w.y),0.)+length(max(w,0.))-e; }
float cyl(vec3 p, float r, float h, float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
// 眼睛高度为 y=0，朝 -z 看。车厢壁在 z=-1.6，桌面在 y=-.24
const vec3 WC=vec3(.275,.085,-1.6); const vec2 WH=vec2(.52,.262); const float WR=.075;
vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }
vec2 map(vec3 p){
  vec3 q=p-WC; float hole=rr(q.xy,WH,WR);
  float wall=max(abs(q.z+.05)-.05,-hole); float lip=length(max(vec2(-hole+.006,q.z+.006),0.))-.006; wall=max(wall,min(lip,.02));
  wall=max(wall,-box(p-vec3(-.585,0,-1.6),vec3(.0016,2.,.004),.001));
  vec2 d=vec2(wall,1.);
  float trim=rr(q.xy,WH-.004,WR); vec2 tw=vec2(abs(trim)-.0055,abs(q.z+.062)-.012); d=U(d,vec2(min(max(tw.x,tw.y),0.)+length(max(tw,0.))-.002,3.));
  vec3 t=p-vec3(0,-.255,-1.1); d=U(d,vec2(slab(t,vec2(2.,.485),.02,.015,.006),2.)); // 小桌
  float fold=sin(p.x*150.+sin(p.x*31.)*1.3)*.017+sin(p.x*47.+1.)*.006; // 帘子
  vec3 c=p-vec3(-.315,.10,-1.555-fold*1.);  float cu=box(c,vec3(.088+.006*sin(p.y*7.),.345,.0016),.001)*.32; d=U(d,vec2(cu,4.));
  float rail=max(length(p.yz-vec2(.452,-1.553))-.006,abs(p.x)-3.); d=U(d,vec2(rail,3.));
  vec3 m=p-vec3(.505,-.24+.053,-1.33); // 纸杯
  float r=.0325+m.y*.10; float cup=max(length(m.xz)-r,abs(m.y)-.052)*.95; d=U(d,vec2(cup,7.));
  d=U(d,vec2(slab(m-vec3(0,.0545,0),vec2(.0398),.0398,.0045,.002),5.)); d=U(d,vec2(slab(m-vec3(0,.0615,0),vec2(.0335),.0335,.0042,.002),5.));
  float sl=max(length(m.xz)-r-.0012,abs(m.y+.004)-.021)*.95; d=U(d,vec2(sl,8.));
  vec3 b=p-vec3(.335,-.24+.0085,-1.17); float a=-.30; b.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*b.xz; d=U(d,vec2(slab(b,vec2(.074,.105),.004,.0085,.0015),9.)); // 书
  return d;
}
vec3 nrm(vec3 p){ vec2 e=vec2(.0004,0); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 sky(vec3 p, vec3 d){ // 往窗外是天和海，往回是车厢里的漫射光
  if(d.z<-.02&&p.z<-1.2){ float up=d.y; vec3 c=mix(vec3(.62,.74,.78),vec3(1.02,1.02,.99),smoothstep(-.06,.10,up)); c=mix(c,vec3(.80,.90,1.),smoothstep(.2,.9,up)); c*=1.55; return c; }
  float k=smoothstep(-.4,1.,d.y); vec3 c=mix(vec3(.30,.275,.245),vec3(.80,.775,.735),k); c+=vec3(1.,.96,.90)*1.7*smoothstep(.62,.95,dot(d,normalize(vec3(-.75,.25,.62)))); return c; }
bool march(vec3 ro, vec3 rd, out vec3 p, out float id){ float t=.0; for(int i=0;i<150;i++){ p=ro+rd*t; vec2 h=map(p); if(h.x<.00012*(1.+t)){ id=h.y; return true; } t+=h.x*.9; if(t>5.) break; } return false; }
vec3 cosH(vec3 n){ float a=6.2831853*rnd(), z=2.*rnd()-1.; return normalize(n+vec3(sqrt(max(0.,1.-z*z))*vec2(cos(a),sin(a)),z)*.999); }
void main(){
  seed=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uFrame)*26699u|1u; for(int i=0;i<4;i++) rnd();
  vec2 px=gl_FragCoord.xy+vec2(rnd(),rnd())-.5; vec2 uv=vec2(px.x/uRes.x,1.-px.y/uRes.y);
  vec3 dir=vec3((uv.x-.5)/F,-(uv.y-HZ)*(uRes.y/uRes.x)/F,-1.); float la=6.2831853*rnd(); vec2 lens=sqrt(rnd())*.0065*vec2(cos(la),sin(la));
  vec3 focus=dir*1.25; vec3 ro=vec3(lens,0); vec3 rd=normalize(focus-ro);
  vec3 col=vec3(0), thr=vec3(1); float a=0.;
  for(int b=0;b<6;b++){ vec3 p; float id; if(!march(ro,rd,p,id)){ if(b==0) break; col+=thr*sky(ro+rd*max(0.,(-1.68-ro.z)/min(rd.z,-1e-4))*step(rd.z,0.),rd); break; }
    if(b==0) a=1.; vec3 n=nrm(p); if(dot(n,rd)>0.) n=-n;
    vec3 alb=vec3(.8); float rough=1., spec=.0; vec3 f0=vec3(.04); bool metal=false; vec3 em=vec3(0);
    if(id<1.5){ alb=vec3(.80,.775,.73); spec=1.; rough=.55; }
    else if(id<2.5){ alb=vec3(.72,.62,.49)*(.97+.05*noise(p.xz*vec2(420.,420.))); spec=1.; rough=.42; f0=vec3(.03); }
    else if(id<3.5){ metal=true; alb=vec3(.80,.79,.78); rough=.3; }
    else if(id<4.5){ alb=vec3(.66,.71,.72)*(.94+.10*noise(p.xy*vec2(1500.,1500.))); rough=.95; }
    else if(id<5.5){ alb=vec3(.84,.83,.80); spec=1.; rough=.3; }
    else if(id<7.5){ alb=vec3(.86,.84,.80); rough=.6; spec=1.; }
    else if(id<8.5){ alb=vec3(.60,.43,.28); rough=.9; }
    else { alb=n.y>.6?vec3(.62,.27,.16):(abs(p.y+.2315)<.0068?vec3(.86,.83,.76):vec3(.62,.27,.16)); rough=.9; }
    col+=thr*em;
    vec3 r=reflect(rd,n); r=normalize(r+rough*rough*1.6*(cosH(n)-n*.0)*vec3(1)); if(dot(r,n)<0.) r=reflect(r,n);
    float c=clamp(1.+dot(rd,n),0.,1.); vec3 fr=f0+(1.-f0)*pow(c,5.)*(1.-rough*.7);
    if(metal){ thr*=alb; ro=p+n*.0012; rd=r; }
    else if(spec>.5&&rnd()<max(.08,fr.x)){ thr*=fr/max(.08,fr.x); ro=p+n*.0012; rd=r; }
    else { thr*=alb*(spec>.5?(1.-fr)/(1.-max(.08,fr.x)):vec3(1)); ro=p+n*.0012; vec3 sd=normalize(normalize(vec3(.50,.66,-.56))+.028*cosH(vec3(0,0,1))); float sc=dot(n,sd); vec3 sp; float si; if(sc>0.&&!march(ro,sd,sp,si)) col+=thr*vec3(1.,.90,.74)*2.3*sc; rd=cosH(n); }
  }
  col=min(col,vec3(34.));
  vec4 prev=texelFetch(uPrev,ivec2(gl_FragCoord.xy),0); o=prev+vec4(col*a,a);
}
