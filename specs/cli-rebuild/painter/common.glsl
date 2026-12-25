float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float rdg(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){float n=1.-abs(2.*vn(p)-1.);s+=a*n*n;p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 hx(int c){return vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.;}
float bump(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
struct Hour{vec3 top,low,sun,shade;float night;};
Hour mixH(Hour a,Hour b,float k){return Hour(mix(a.top,b.top,k),mix(a.low,b.low,k),mix(a.sun,b.sun,k),mix(a.shade,b.shade,k),mix(a.night,b.night,k));}
Hour hour(float t){
 Hour a=Hour(hx(0xaebfca),hx(0xf0dfc6),hx(0xf6dcb4),hx(0x7f86a6),0.);
 Hour b=Hour(hx(0x94b3cc),hx(0xe9e6d6),hx(0xf7ecc9),hx(0x7288a6),0.);
 Hour c=Hour(hx(0x9db4c4),hx(0xf0e0bd),hx(0xf8e2ac),hx(0x75809f),0.);
 Hour d=Hour(hx(0xa9adb8),hx(0xf1cf9f),hx(0xf6cf96),hx(0x737590),0.);
 Hour e=Hour(hx(0x8a92ab),hx(0xeeb894),hx(0xf1b088),hx(0x5d6480),.12);
 Hour n=Hour(hx(0x27304f),hx(0x5d6589),hx(0x8f9bbd),hx(0x232a47),1.);
 if(t<.25)return mixH(a,b,t/.25);if(t<.5)return mixH(b,c,(t-.25)/.25);if(t<.75)return mixH(c,d,(t-.5)/.25);if(t<1.)return mixH(d,e,(t-.75)/.25);return mixH(e,n,clamp(t-1.,0.,1.));}

vec3 skyc(vec2 p,float hz,Hour H,float t,out float cm,out float an){float day=1.-H.night;float v=clamp((p.y-hz)/(1.-hz),0.,1.);vec3 c=mix(H.low,H.top,pow(v,.72));
 vec2 q=vec2(p.x*1.25+5.,p.y*2.7);vec2 w=vec2(fbm(q+3.7),fbm(q+12.2));float cl=fbm(q*vec2(1.,1.35)+w*1.6);cm=smoothstep(.42,.62,cl)*(.35+.65*smoothstep(0.,.4,v));
 float lit=smoothstep(-.06,.10,cl-fbm(q*vec2(1.,1.35)+w*1.6+vec2(-.13,-.16)));vec3 cd=mix(mix(H.shade,H.top,.6),mix(H.sun,vec3(1.,.98,.94),.4*day),lit);c=mix(c,cd,cm*(.85-.45*H.night));
 if(H.night>.4)c+=step(.9968,h2(floor(p*vec2(230.))))*.55*v*H.night;an=(fbm(q*.7+w*.6)-.5)*1.7;return c;}
float tt(float x,float T){return T>=0.?T:clamp(x/5.,0.,1.)*1.9;}
float ridge(float x,float s,float f){return pow(rdg(vec2(x*f+s,s*2.3)),1.2);}
vec3 mount(vec3 c,vec2 p,float top,float hz,Hour H,vec3 g,float gk,inout vec4 aux){if(p.y>top)return c;float d=top-p.y;vec2 r=vec2(p.x*5.6+d*2.4,p.y*3.8-d);float n=rdg(r),l=smoothstep(-.10,.13,(n-rdg(r+vec2(.10,.05)))*1.25+.02);
 vec3 sh=mix(H.shade,H.top,.3),lt=mix(mix(H.sun,H.low,.4),H.shade,.2);sh=mix(sh,g*.75,gk);lt=mix(lt,mix(g,H.sun,.4),gk);vec3 k=mix(sh,lt,l);k=mix(k,H.low,.45*(1.-smoothstep(hz-.02,hz+.18,p.y)));aux.r=mix(-1.,.9,l)+.5*(n-.5);aux.g=.32;return k;}
