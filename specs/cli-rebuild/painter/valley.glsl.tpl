
const float LIT=@LIT@;const float ZO=@ZO@;const float XO=@XO@;const float HZ=.66;const float CH=1.02;
float riverX(float z){return 1.5*clamp(abs(mod(z/4.6,2.)-1.)*2.6-.8,0.,1.)-.75;}
float chipH(vec2 g,out vec2 uv,out float kind,out vec2 id){vec2 cs=vec2(1.15,1.0);id=floor(g/cs);vec2 f=(fract(g/cs)-.5)*cs;float r=h2(id+11.);uv=vec2(0);kind=0.;
 vec2 cc=(id+.5)*cs;if(abs(cc.x-riverX(cc.y))<.95)return 0.;
 if(r<.34){vec2 hs=r<.17?vec2(.36,.19):vec2(.24,.27);if(abs(f.x)<hs.x&&abs(f.y)<hs.y){uv=f/hs;kind=1.;return .09+.07*h2(id+2.);}}
 else if(r<.50){for(int i=-1;i<2;i++){vec2 k=f-vec2(float(i)*.30,.0);if(length(k)<.115){uv=k/.115;kind=2.;return .24;}}}
 else if(r<.62){vec2 k=mod(f+.5,vec2(.25,.33))-vec2(.125,.165);if(abs(k.x)<.06&&abs(k.y)<.10&&abs(f.x)<.45&&abs(f.y)<.40){uv=k/vec2(.06,.10);kind=3.;return .055;}}
 return 0.;}
float stairs(float z,float L,float J){return J*(floor(z/L)+clamp((fract(z/L)-.45)*L/J,0.,1.));}
float line(float v,float sp,float w,float aa){return 1.-smoothstep(w,w+aa,abs(fract(v/sp)-.5)*sp);}
vec3 scene(vec2 p,float T,out vec4 aux){float t=tt(p.x,T);Hour H=hour(t);float day=1.-H.night;aux=vec4(0,.1,0,1);float cm,an;vec3 c=skyc(p,HZ,H,t,cm,an);aux.r=an;aux.g=.04+cm*.1;
 c=mount(c,p,HZ-.01+.05+.24*ridge(p.x,4.3,1.05),HZ,H,vec3(.5),0.,aux);c=mount(c,p,HZ-.02+.02+.13*ridge(p.x,9.1,1.6),HZ,H,hx(0x7f9180),.55,aux);
 if(p.y<HZ){float d=HZ-p.y+.012;float hm=.26;float hit=-1.,kind=0.,top=0.;vec2 uv,id,g;
  for(int i=0;i<26;i++){float h=hm*(1.-float(i)/25.);float z=(CH-h)/d;g=vec2((p.x-2.5)*z+XO,z+ZO);float k;vec2 u,j;float b=chipH(g,u,k,j);if(b>0.&&b>=h){hit=h;kind=k;uv=u;id=j;top=1.-step(hm/25.*1.05,b-h);break;}}
  float z=CH/d;vec2 gg=vec2((p.x-2.5)*z+XO,z+ZO);float aa=.006+.012*z;float haze=smoothstep(4.,26.,z);float va=atan(HZ+.02-p.y,2.5-p.x);if(va>1.57)va-=3.1416;
  // 田
  vec2 fc=vec2(.62,.74);vec2 fi=floor(gg/fc+vec2(0,.3*floor(gg.x/fc.x)));float r=h2(fi+5.);vec3 f=r<.26?hx(0x5f8a72):r<.50?hx(0x729a78):r<.62?hx(0xa9ad78):r<.84?hx(0x4f7c6c):hx(0x86a47c);
  float rows=.5+.5*sin(gg.x*70.*(r<.5?1.:0.)+gg.y*44.*(r<.5?0.:1.));f=mix(f,f*.86,rows*.5*(1.-smoothstep(2.,6.,z)));f=mix(mix(f,H.shade,.22),mix(f,H.sun,.30),smoothstep(.35,.65,fbm(gg*1.6)));f=mix(f,f*.38+H.shade*.42,H.night);aux.r=va+(r-.5)*.3;aux.g=.32;
  // 走线：直的、拐四十五度的水渠
  float ga=floor(gg.x/1.15),gb=floor(gg.y/1.0);float m=0.;float xs=gg.x-stairs(gg.y,3.1,.46);float zs=gg.y-stairs(gg.x,2.7,.40);
  if(h2(vec2(floor(xs/.69),3.))<.62)m=max(m,line(xs,.23,.022,aa));if(h2(vec2(floor(zs/.60),8.))<.46)m=max(m,line(zs,.20,.018,aa*1.4));
  vec3 wat=mix(mix(H.low,H.top,.35),vec3(1.,.97,.88),.25*day);wat=mix(wat,hx(0xf0c27a),.72*day);wat=mix(wat,mix(hx(0x6f7a99),hx(0xffc777),LIT),H.night);float gl=vn(vec2(gg.x*30.,gg.y*5.));
  f=mix(f,mix(wat*.86,wat,gl),m*.92);if(m>.5){aux.g=.8;aux.r=va;}
  // 过孔
  vec2 vc=vec2(.575,.5);vec2 vi=floor(gg/vc);vec2 vf=(fract(gg/vc)-.5)*vc;if(h2(vi+31.)<.30){float rr=length(vf);float ring=smoothstep(.105+aa,.105,rr);f=mix(f,mix(hx(0xe6bd7c),H.sun,.3)*(1.-.25*H.night),ring);f=mix(f,mix(hx(0x4d6872),H.shade,.3),smoothstep(.052+aa,.052,rr));if(ring>.4){aux.g=1.;aux.r=0.;}}
  // 总线：一束并排的水道，就是河
  float rx=gg.x-riverX(gg.y);if(abs(rx)<.53){vec3 lv=mix(hx(0xe9d5a4),H.sun,.3)*(1.-.5*H.night);vec3 wr=mix(mix(H.low,H.top,.72),hx(0x7fa9bb),.42);wr=mix(wr,vec3(1.,.98,.9),.26*smoothstep(.60,.86,vn(vec2(gg.x*40.,gg.y*16.)))*day);wr=mix(wr,hx(0x22324a),.70*H.night);
   float e=smoothstep(.47,.455,abs(rx));f=mix(lv,wr,e);float dz=.01;float xp=(riverX(gg.y+dz)-riverX(gg.y))/dz;aux.r=atan(CH/(z*z),xp/z-(gg.x-XO)/(z*z));if(aux.r>1.57)aux.r-=3.1416;aux.g=.55;}
  // 引脚
  {vec2 cs=vec2(1.15,1.0);vec2 ii=floor(gg/cs);vec2 ff=(fract(gg/cs)-.5)*cs;float q=h2(ii+11.);vec2 cc=(ii+.5)*cs;if(q<.34&&abs(cc.x-riverX(cc.y))>=.95){vec2 hs=q<.17?vec2(.36,.19):vec2(.24,.27);if(abs(ff.x)<hs.x&&abs(ff.y)<hs.y+.14&&abs(ff.y)>=hs.y){float pn=line(ff.x+.5,.12,.034,aa);f=mix(f,mix(hx(0xf0cf92),H.sun,.3)*(1.-.35*H.night),pn);aux.g=.9;aux.r=va;}}}
  // 影子
  if(hit<0.){float k;vec2 u,j;float sh=0.;for(int i=1;i<4;i++){float b=chipH(gg+vec2(-.075,-.03)*float(i),u,k,j);sh=max(sh,step(.05*float(i),b));}f=mix(f,f*.55+H.shade*.28,sh*.8*day);}
  c=f;
  if(hit>=0.){vec3 b;if(kind<1.5){b=top>.5?mix(hx(0x46606c),H.sun,.16+.10*vn(uv*5.)):mix(hx(0x2f4450),H.shade,.25);if(top>.5){if(length(uv-vec2(-.78,.62))<.12)b=hx(0xe9d3a2);}
     else{float wl=line(uv.x+2.,.16,.045,.01)*step(.3,hit/.12);b=mix(b,hx(0xffd58c),wl*(.10+.90*H.night*LIT));}aux.r=top>.5?va*.0:1.5;}
   else if(kind<2.5){float s=smoothstep(-1.,.7,uv.x);b=top>.5?mix(hx(0xd9dcd4),H.sun,.3):mix(mix(hx(0x5f7684),H.shade,.35),mix(hx(0xc6d0cc),H.sun,.4),s);if(top<.5&&uv.x>-.55&&uv.x<-.12)b=mix(b,hx(0x3f5663),.65);if(top>.5&&(abs(uv.x)<.13||abs(uv.y)<.13)&&length(uv)<.8)b*=.78;aux.r=top>.5?0.:1.57;}
   else{b=top>.5?mix(hx(0xb8694a),H.sun,.22):mix(hx(0x7e4a3e),H.shade,.25);if(abs(uv.x)<1.&&abs(uv.y)>.66)b=mix(hx(0xe8e1cf),H.sun,.2);aux.r=0.;}
   c=b*(1.-.42*H.night*(kind<1.5&&top<.5?0.:1.));aux.g=1.;}
  c=mix(c,mix(H.low,H.shade,.25),haze*.72);}
 return clamp(c,0.,1.);}
