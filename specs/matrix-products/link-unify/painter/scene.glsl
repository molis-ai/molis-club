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
const float HZ=.435;
float farH(float x){float e=1.-smoothstep(1.7,2.75,x);e=max(e,.42*bump(x,3.0,3.75,.28));
 return HZ-.02+e*(.10+.40*pow(rdg(vec2(x*1.25+1.7,3.3)),1.25)+.05*vn(vec2(x*14.,1.)));}
float nextH(float x){float e=1.-smoothstep(1.3,2.25,x);e=max(e,.55*bump(x,3.35,3.95,.22));
 return HZ-.03+e*(.05+.24*pow(rdg(vec2(x*1.7+8.4,9.1)),1.1)+.025*vn(vec2(x*22.,4.)));}
float midH(float x){float e=.31+.075*sin(x*2.3+.6)+.05*(fbm(vec2(x*2.6,2.))-.5);
 e-=.19*bump(x,1.95,3.9,.32);e+=.085*bump(x,4.18,4.80,.20)+.055*bump(x,4.36,4.56,.09)+.012*(vn(vec2(x*17.,6.))-.5);e-=.16*smoothstep(4.72,5.05,x);return e;}
float nearH(float x){return .115+.05*sin(x*1.9+2.2)+.05*(fbm(vec2(x*3.,8.))-.5)+.05*bump(x,2.0,2.7,.3);}
float roadY(float x){return midH(x)*.60+.03*sin(x*6.)+.022*sin(x*2.7+1.);}
// 返回：颜色；aux = 笔向、细节、保留
vec3 scene(vec2 p,float T,out vec4 aux){
 float t=T>=0.?T:clamp(p.x/5.,0.,1.);Hour H=hour(t);float day=1.-H.night;
 aux=vec4(0.,.1,0,1);
 // 天
 float v=clamp((p.y-HZ)/(1.-HZ),0.,1.);
 vec3 c=mix(H.low,H.top,pow(v,.72));
 vec2 q=vec2(p.x*1.15,p.y*2.5);vec2 w=vec2(fbm(q+1.7),fbm(q+9.2));float cl=fbm(q*vec2(1.,1.35)+w*1.5);
 float cm=smoothstep(.43,.62,cl)*(.35+.65*smoothstep(0.,.35,v));float lit=smoothstep(-.06,.10,cl-fbm(q*vec2(1.,1.35)+w*1.5+vec2(-.13,-.16)));
 vec3 cloud=mix(mix(H.shade,H.top,.62),mix(H.sun,vec3(1.,.98,.94),.40*day),lit);
 c=mix(c,cloud,cm*(.85-.45*H.night));
 vec2 sun=vec2(4.88,.505);float sd=length((p-sun)*vec2(1.,1.35));if(T<0.||T>.8){c=mix(c,vec3(1.,.90,.70),day*exp(-sd*sd*32.)*.85);c=mix(c,vec3(1.,.97,.86),day*smoothstep(.042,.034,sd));}
 if(H.night>.5){float st=step(.9972,h2(floor(p*vec2(210.))));c+=st*.5*v;}
 aux.r=(fbm(q*.7+w*.6)-.5)*1.7;aux.g=.04+cm*.10;
 // 远山
 float fh=farH(p.x);
 if(p.y<fh){float d=fh-p.y;vec2 r=vec2(p.x*5.2+d*2.2,p.y*3.4-d*1.);float n=rdg(r),n2=rdg(r+vec2(.10,.05));float l=smoothstep(-.10,.13,(n-n2)*1.25+.02);
  float snow=smoothstep(.62,.74,p.y+.09*(n-.5))*.8;
  vec3 sh=mix(H.shade,H.top,.34),lt=mix(mix(H.sun,H.low,.4),H.shade,.24);
  c=mix(sh,lt,l);c=mix(c,mix(mix(H.top,vec3(1),.35),vec3(1.,.97,.9),l),snow*day);
  c=mix(c,H.low,.42*(1.-smoothstep(HZ-.02,HZ+.22,p.y)));aux.r=mix(-1.05,.95,l)+.5*(n-.5);aux.g=.34;}
 float nh=nextH(p.x);
 if(p.y<nh){float d=nh-p.y;vec2 r=vec2(p.x*7.+d*3.,p.y*5.);float n=rdg(r),n2=rdg(r+vec2(.11,.04));float l=smoothstep(-.10,.14,(n-n2)*1.2);
  vec3 sh=mix(H.shade,hx(0x5f7672),.42),lt=mix(hx(0xa9ab84),H.sun,.42);lt=mix(lt,H.shade,.22+.5*H.night);sh=mix(sh,H.shade*.8,H.night);
  c=mix(sh,lt,l);float tr=smoothstep(.50,.62,fbm(vec2(p.x*26.,p.y*30.)));c=mix(c,mix(sh,hx(0x4a5f55),.5)*(1.-.4*H.night),tr*.6*(1.-l*.5));
  c=mix(c,H.low,.34*(1.-smoothstep(HZ-.03,HZ+.12,p.y))*day);aux.r=mix(-.7,.6,l);aux.g=.3;}
 // 海
 float sea=smoothstep(.62,1.05,p.x);float mh=midH(p.x);
 if(p.y<HZ){float dd=(HZ-p.y)/HZ;vec3 sky=mix(H.low,H.top,clamp(.18+dd*1.25,0.,1.));
  vec3 deep=mix(hx(0x54808e),H.shade,.45)*(1.-.45*H.night);c=mix(sky,deep,.22+.45*dd);
  float ripple=vn(vec2(p.x*16.,p.y*170.))*.6+vn(vec2(p.x*46.,p.y*330.))*.4;c=mix(c,mix(sky,vec3(1.,.98,.92),.28*day),smoothstep(.54,.80,ripple)*.6);c=mix(c,deep*.86,smoothstep(.50,.22,ripple)*.4);
  float mr=max(farH(p.x),nextH(p.x));float ref=smoothstep(HZ-(mr-HZ)*.95,HZ,p.y)*step(HZ+.01,mr);c=mix(c,mix(H.shade,H.low,.32),ref*.5*(.55+.6*ripple));
  if(T<0.||T>.8){float gl=exp(-pow((p.x-sun.x)/(.04+.30*dd),2.));c=mix(c,vec3(1.,.86,.62),day*gl*smoothstep(.40,.62,ripple)*.95);}
  aux.r=.0+.10*(ripple-.5);aux.g=.32;}
 // 高架铁路和火车
 {float x=p.x,y=p.y;float dk=.262;if(x>2.0&&x<3.02){float cell=.085,u=(fract(x/cell)-.5)*cell;float arch=step(length(vec2(u,max(y-(dk-.062),0.)))-.031,0.);
   if(y<dk&&y>dk-.17&&arch<.5){float s=smoothstep(-.03,.04,u);c=mix(mix(hx(0x8b8299),H.shade,.35),mix(hx(0xe3cda9),H.sun,.35),s*.75+.12);c=mix(c,H.low,.18);aux.r=1.5;aux.g=.8;}
   if(y<dk+.007&&y>=dk){c=mix(hx(0xefe0c2),H.sun,.3);aux=vec4(0,.9,0,1);}
   float tx=(x-2.36)/.34;if(tx>0.&&tx<1.&&y>dk+.007&&y<dk+.032){float car=fract(tx*4.);if(car>.03){c=mix(hx(0x4d6b7b),H.shade,.2);if(y>dk+.018&&y<dk+.027)c=mix(hx(0xd9cfb8),hx(0xffdc98),.3+.6*H.night);if(y>=dk+.027)c=mix(hx(0xe4dccb),H.sun,.3);aux=vec4(0,1.,0,1);}}
  }}
 // 近岸丘陵、田、树、路
 if(p.y<mh){float d=mh-p.y;float per=1./(.12+d*2.4);
  vec2 g=vec2(p.x*7.+d*3.5*sin(p.x*3.),d*20.*(.45+.55*per*.3));vec2 id=floor(g+vec2(.5*sin(g.y*1.3),.35*sin(g.x*1.1)));float r=h2(id+3.);
  vec3 f=r<.24?hx(0x8e9870):r<.44?hx(0xada77a):r<.64?hx(0xc9b383):r<.82?hx(0x7c8a6c):hx(0xb39a78);f=mix(f,hx(0x9b9a78),.30);
  float sl=fbm(vec2(p.x*4.,p.y*6.));float l=smoothstep(.36,.62,sl+.22*(midH(p.x-.02)-midH(p.x+.02))*12.);
  f=mix(mix(f,H.shade,.40),mix(f,H.sun,.36),l);f=mix(f,f*.55+H.shade*.32,H.night*.9);
  c=f;aux.r=.12+.30*(midH(p.x+.03)-midH(p.x-.03))*10.+(r-.5)*.5;aux.g=.34;
  // 路
  float ry=roadY(p.x),rw=(.0022+.010*pow(smoothstep(.29,.06,ry),1.6))*(.75+.5*vn(vec2(p.x*30.,3.)))*smoothstep(.30,.42,vn(vec2(p.x*3.1,14.))+.18*smoothstep(.2,.1,ry));float rd=abs(p.y-ry);if(rd<rw&&(p.x<2.05||p.x>3.0)){c=mix(mix(hx(0xe9d9b6),H.sun,.3),H.shade,.12+.6*H.night);aux.r=atan(roadY(p.x+.01)-roadY(p.x-.01),.02);aux.g=.7;}
  // 树丛
  float e=fbm(vec2(p.x*7.+4.,p.y*17.));float tr=smoothstep(.53,.57,e+.10*smoothstep(.022,.0,d)*(.4+vn(vec2(p.x*5.,2.)))+.05*vn(vec2(p.x*70.,p.y*70.))-.02);if(rd>rw*1.5){float tl=smoothstep(.0,.07,e-fbm(vec2(p.x*7.+4.11,p.y*17.+.17)));vec3 tc=mix(mix(hx(0x44564f),H.shade,.38),mix(hx(0x8d9163),H.sun,.20),tl*.8);tc=mix(tc,tc*.45+H.shade*.25,H.night);c=mix(c,tc,tr);aux.r=mix(aux.r,.9,tr);aux.g=mix(aux.g,.5,tr);}}
 // 房子
 #define HOUSE(cx,cy,s,rc) {vec2 u=(p-vec2(cx,cy))/s;if(u.y>0.&&u.y<.62&&abs(u.x)<.5){float side=step(.12,u.x);c=mix(mix(hx(0xb9aeb4),H.shade,.3),mix(hx(0xf3e4c9),H.sun,.35),side);c*=1.-.5*H.night;if((abs(u.x-.30)<.055||abs(u.x+.18)<.05)&&abs(u.y-.32)<.12)c=mix(hx(0x716f80),hx(0xffcf7d),H.night*.95+.10);aux=vec4(1.57,1.,0,1);}float ro=.62+.46*(1.-abs(u.x)/.60);if(u.y>=.60&&u.y<ro&&abs(u.x)<.60){c=mix(mix(rc,H.shade,.42),mix(rc,H.sun,.28),step(0.,u.x));c*=1.-.45*H.night;aux=vec4(u.x>0.?-.65:.65,1.,0,1);}}
 HOUSE(.80,.283,.052,hx(0xa9745a)) HOUSE(.838,.279,.034,hx(0x8f7f75))
 for(int i=0;i<11;i++){float a=float(i);float cx=1.56+.027*a+.012*h1(a);float cy=midH(cx)-.012-.045*h1(a+20.);float s=.022+.016*h1(a+5.);vec3 rc=h1(a+9.)<.6?hx(0xb07a5e):hx(0x94766e);HOUSE(cx,cy,s,rc)}
 {float cx=1.735,cy=midH(1.735)-.02;vec2 u=(p-vec2(cx,cy));if(abs(u.x)<.0062&&u.y>0.&&u.y<.066){c=mix(mix(hx(0xb9aeb4),H.shade,.3),hx(0xf4e6cb),step(.0,u.x))*(1.-.5*H.night);aux=vec4(1.57,1,0,1);}if(u.y>=.066&&u.y<.066+.034*(1.-abs(u.x)/.0076)&&abs(u.x)<.0076){c=mix(hx(0x7a6272),hx(0xb9704c),step(0.,u.x));aux=vec4(1.4,1,0,1);}}
 // 作坊、船
 HOUSE(3.36,.140,.074,hx(0x7d8790)) HOUSE(3.425,.137,.050,hx(0xa9745a))
 for(int i=0;i<6;i++){float a=float(i);float bd=a<1.?.10:a<2.?.055:a<3.?.028:a<4.?.150:a<5.?.018:.036;vec2 b=vec2(a<1.?3.64:a<2.?3.92:a<3.?4.10:a<4.?3.18:a<5.?3.80:2.86,HZ-bd);float s=.010+.30*bd;vec2 u=(p-b)/s;float hull=.16*sqrt(max(0.,1.-u.x*u.x));if(abs(u.x)<1.&&u.y<.05&&u.y>-hull*1.5){c=mix(mix(h1(a)<.6?hx(0x4a6273):hx(0x7f5a50),H.shade,.25),H.sun,.10+.15*step(0.,u.y));aux=vec4(0,1,0,1);}if(u.x>-.06&&u.x<.75*(1.-(u.y-.1)/1.75)&&u.y>.1&&u.y<1.85){c=mix(hx(0xf0e2ca),H.sun,.35);aux=vec4(1.2,1,0,1);}if(u.x<-.1&&u.x>-.5*(1.-(u.y-.1)/1.3)&&u.y>.1&&u.y<1.4){c=mix(hx(0xd9c4b4),H.shade,.28);aux=vec4(1.9,1,0,1);}}
 // 灯塔、幕布
 {float bx=4.43,by=midH(4.43)-.012;vec2 u=(p-vec2(bx,by))*1.35;float wd=mix(.0195,.0125,clamp(u.y/.20,0.,1.));if(abs(u.x)<wd&&u.y>0.&&u.y<.20){c=mix(mix(hx(0xaaa3b8),H.shade,.3),mix(hx(0xfdf1dc),H.sun,.3),smoothstep(-.4,.35,u.x/wd));aux=vec4(1.57,1,0,1);}
  if(abs(u.x)<.0175&&u.y>=.20&&u.y<.206){c=hx(0x5d4a55);aux=vec4(0,1,0,1);}if(abs(u.x)<.0095&&u.y>=.206&&u.y<.232){c=hx(0xffe9ae);aux=vec4(1.57,1,0,1);}if(u.y>=.232&&u.y<.232+.022*(1.-abs(u.x)/.014)&&abs(u.x)<.014){c=hx(0x7e4a45);aux=vec4(1,1,0,1);}
  vec2 k=p-vec2(4.60,midH(4.60)-.055);if(abs(k.x)<.026&&k.y>0.&&k.y<.030){c=mix(vec3(1.,.985,.95),H.sun,.15);aux=vec4(0,1,0,1);}if((abs(abs(k.x)-.026)<.0012)&&k.y>-.012&&k.y<.032){c=hx(0x5b4a4a);aux=vec4(1.57,1,0,1);}}
 // 近处的草
 float gh=nearH(p.x)+.012*vn(vec2(p.x*60.,1.));
 if(p.y<gh){float d=gh-p.y;float n=fbm(vec2(p.x*12.,p.y*9.));float bl=vn(vec2(p.x*90.+p.y*30.,p.y*26.));vec3 a=mix(hx(0x56655a),H.shade,.36),b=mix(hx(0xa39f70),H.sun,.26);c=mix(a,b,smoothstep(.30,.70,fbm(vec2(p.x*5.,p.y*13.+3.))+.22*(bl-.5)+.16*smoothstep(.06,0.,d)));c=mix(c,mix(hx(0x8d7f86),H.shade,.2),.35*smoothstep(.5,.7,fbm(vec2(p.x*4.+9.,p.y*16.))));
  float fl=step(.93,h2(floor(p*vec2(170.,190.))))*smoothstep(.50,.66,vn(vec2(p.x*7.,p.y*11.)+30.));vec3 fc=h2(floor(p*vec2(170.,190.))+7.)<.5?hx(0xf1dcc0):hx(0xd98e62);c=mix(c,mix(fc,H.sun,.2),fl*.9);
  c=mix(c,c*.4+H.shade*.25,H.night);aux.r=1.0+1.5*(n-.5);aux.g=.30+fl*.6;}
 // 空气：越远越向天光靠
 return clamp(c,0.,1.);}
