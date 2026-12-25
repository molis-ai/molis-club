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
// 桌面 y=0，镜头高 .324，朝 -z 看
const vec3 DC=vec3(.315,.285,-1.5);
vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }
vec2 map(vec3 p){
  vec2 d=vec2(box(p-vec3(0,-.02,-1.02),vec3(3.,.02,.76),.004),1.);
  return d;
  vec3 q=p-DC; // 显示器
  float s=rr(q.xy,vec2(.312,.183),.012); vec2 w=vec2(s+.0025,abs(q.z)-.0095+.0025); float disp=min(max(w.x,w.y),0.)+length(max(w,0.))-.0025;
  d=U(d,vec2(disp,2.));
  vec3 n=p-vec3(DC.x,.105,DC.z-.055); float neck=box(n,vec3(.095,.105,.004),.003); d=U(d,vec2(neck,3.));
  vec3 f=p-vec3(DC.x,.004,DC.z+.02); d=U(d,vec2(slab(f,vec2(.095,.085),.006,.004,.002),3.));
  vec3 k=p-vec3(.33,.0045,-1.13); // 键盘
  float kb=slab(k,vec2(.142,.058),.01,.0045,.002); d=U(d,vec2(kb,4.));
  if(kb<.02){ vec2 g=vec2(.0193,.0186); vec2 c=k.xz/g; vec2 id=clamp(floor(c),vec2(-7.,-3.),vec2(6.,2.)); vec2 l=k.xz-(id+.5)*g; float key=slab(vec3(l.x,k.y-.0055,l.y),vec2(.0081,.0079),.002,.0018,.0006); if(id.y>1.5&&id.x>-4.5&&id.x<2.5){ key=slab(vec3(k.x+.00965,k.y-.0055,l.y),vec2(.066,.0079),.002,.0018,.0006);} d=U(d,vec2(key,5.)); }
  vec3 t=p-vec3(.575,.0045,-1.13); d=U(d,vec2(slab(t,vec2(.078,.058),.01,.0045,.002),6.));
  vec3 m=p-vec3(-.26,.046,-1.42); // 杯子
  float c=cyl(m,.040,.046,.004); c=max(c,-cyl(m-vec3(0,.012,0),.0355,.046,.004)); vec2 hq=vec2(length(m.xy-vec2(-.046,0.))-.024,m.z); float hd=length(hq)-.0052; hd=max(hd,m.x+.036); c=min(c,hd); d=U(d,vec2(c,7.));
  d=U(d,vec2(cyl(m-vec3(0,.024,0),.0353,.001,.0002),8.));
  vec3 b=p-vec3(-.62,.009,-1.22); float a=.22; b.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*b.xz; d=U(d,vec2(slab(b,vec2(.105,.148),.006,.009,.002),9.));
  vec3 e=p-vec3(-.59,.0215,-1.2); a=-.9; e.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*e.xz; float pn=max(length(vec2(e.x,e.y))-.0037,abs(e.z)-.085); d=U(d,vec2(pn,10.));
  return d;
}
vec3 nrm(vec3 p){ vec2 e=vec2(.0004,0); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 wood(vec2 p){ float w=.19; float id=floor(p.y/w); p.x+=id*3.7; float y=fract(p.y/w); vec2 q=vec2(p.x*1.5,p.y*22.)+id*9.; float g=fbm(q+fbm(q*vec2(.7,.3))*2.4); float fine=noise(vec2(p.x*30.,p.y*900.)); vec3 c=mix(vec3(.60,.43,.275),vec3(.78,.615,.435),smoothstep(.25,.75,g)); c*=.93+.1*fine; c*=mix(.94,1.05,hash(vec2(id,3.))); c*=mix(.72,1.,smoothstep(0.,.006,min(y,1.-y)*w*2.)); return pow(c,vec3(1.75))*vec3(.98,.93,.86); }
vec3 sky(vec3 d){ // 天窗在顶上偏后，左边有一面亮墙，右后有门
  float up=d.y*.5+.5; vec3 c=mix(vec3(.13,.115,.10),vec3(.46,.45,.44),smoothstep(.1,.95,up));
  float k=smoothstep(.86,.965,dot(d,normalize(vec3(-.42,.86,-.30)))); c+=vec3(1.,.975,.93)*k*9.5;
  float w=smoothstep(.86,.97,dot(d,normalize(vec3(-.92,.25,.45)))); c+=vec3(1.,.97,.92)*w*1.6;
  return c; }
bool march(vec3 ro, vec3 rd, out vec3 p, out float id){ float t=.0; for(int i=0;i<150;i++){ p=ro+rd*t; vec2 h=map(p); if(h.x<.00012*(1.+t)){ id=h.y; return true; } t+=h.x*.9; if(t>5.) break; } return false; }
vec3 cosH(vec3 n){ float a=6.2831853*rnd(), z=2.*rnd()-1.; return normalize(n+vec3(sqrt(max(0.,1.-z*z))*vec2(cos(a),sin(a)),z)*.999); }
void main(){
  seed=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uFrame)*26699u|1u; for(int i=0;i<4;i++) rnd();
  vec2 px=gl_FragCoord.xy+vec2(rnd(),rnd())-.5; vec2 uv=vec2(px.x/uRes.x,1.-px.y/uRes.y);
  vec3 dir=vec3((uv.x-.5)/F,-(uv.y-HZ)*(uRes.y/uRes.x)/F,-1.); float la=6.2831853*rnd(); vec2 lens=sqrt(rnd())*.0042*vec2(cos(la),sin(la));
  vec3 focus=vec3(0,.324,0)+dir*1.5; vec3 ro=vec3(lens.x,.324+lens.y,0); vec3 rd=normalize(focus-ro);
  vec3 col=vec3(0), thr=vec3(1); float a=0.;
  for(int b=0;b<4;b++){ vec3 p; float id; if(!march(ro,rd,p,id)){ if(b==0) break; col+=thr*sky(rd); break; }
    if(b==0) a=1.; vec3 n=nrm(p); if(dot(n,rd)>0.) n=-n;
    vec3 alb=vec3(.8); float rough=1., spec=.0; vec3 f0=vec3(.04); bool metal=false; vec3 em=vec3(0);
    if(id<1.5){ alb=wood(p.xz); rough=.38; spec=1.; f0=vec3(.035); n=normalize(n+vec3((noise(p.xz*vec2(30,900.))-.5)*.03,0,(noise(p.xz*vec2(40.,700.)+9.)-.5)*.05)); }
    else if(id<2.5){ vec3 q=p-DC; if(q.z>.0085){ alb=vec3(.006); f0=vec3(.04); spec=1.; rough=.02; if(rr(q.xy,vec2(.2985,.168),.002)<0.){ em=vec3(.42,.47,.56)*.55*mix(.8,1.25,q.y*2.+.5);} } else { metal=true; alb=vec3(.83,.83,.84); rough=.28; } }
    else if(id<3.5){ metal=true; alb=vec3(.83,.83,.84); rough=.3; }
    else if(id<4.5||(id>5.5&&id<6.5)){ if(id>5.&&n.y>.7){ alb=vec3(.82); spec=1.; rough=.25; } else { metal=true; alb=vec3(.84,.84,.85); rough=.32; } }
    else if(id<5.5){ alb=vec3(.80); spec=1.; rough=.45; }
    else if(id<7.5){ alb=vec3(.72,.69,.63); spec=1.; rough=.22; }
    else if(id<8.5){ alb=vec3(.05,.025,.012); spec=1.; rough=.03; }
    else if(id<9.5){ alb=n.y>.6?vec3(.20,.27,.31):vec3(.84,.81,.75); rough=.6; spec=1.; }
    else { alb=vec3(.72,.36,.16); spec=1.; rough=.3; }
    if(b>0||id<1.5||id>2.5) col+=thr*em; // 屏幕本身留黑，只让它照亮桌面
    vec3 r=reflect(rd,n); r=normalize(r+rough*rough*1.6*(cosH(n)-n*.0)*vec3(1)); if(dot(r,n)<0.) r=reflect(r,n);
    float c=clamp(1.+dot(rd,n),0.,1.); vec3 fr=f0+(1.-f0)*pow(c,5.)*(1.-rough*.7);
    if(metal){ thr*=alb; ro=p+n*.0012; rd=r; }
    else if(spec>.5&&rnd()<max(.08,fr.x)){ thr*=fr/max(.08,fr.x); ro=p+n*.0012; rd=r; }
    else { thr*=alb*(spec>.5?(1.-fr)/(1.-max(.08,fr.x)):vec3(1)); ro=p+n*.0012; rd=cosH(n); }
  }
  col=min(col,vec3(12.));
  vec4 prev=texelFetch(uPrev,ivec2(gl_FragCoord.xy),0); o=prev+vec4(col*a,a);
}
