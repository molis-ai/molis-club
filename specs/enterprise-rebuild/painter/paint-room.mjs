// node paint.mjs out.png W H x0 y0 worldHeight [T|-1]
import {readFile,writeFile} from 'node:fs/promises';
const [,,sc,out,W,H,x0,y0,wh,T='-1',mode='paint']=process.argv;const {chromium}=await import(process.env.PLAYWRIGHT_MODULE);
const scene=await readFile(new URL('./common.glsl',import.meta.url),'utf8')+await readFile(new URL('./'+sc+'.glsl',import.meta.url),'utf8');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage();p.on('console',m=>console.log(m.text()));
const url=await p.evaluate(({scene,W,H,x0,y0,wh,T,mode})=>{
const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('webgl2',{preserveDrawingBuffer:true,alpha:false});g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
const full=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const mk=(v,f)=>{const P=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))console.log(g.getShaderInfoLog(h));g.attachShader(P,h)}g.linkProgram(P);return P};
const U=(P,o)=>{g.useProgram(P);for(const k in o){const l=g.getUniformLocation(P,k),v=o[k];if(Array.isArray(v))g['uniform'+v.length+'f'](l,...v);else g.uniform1f(l,v)}};
const tex=(mip,f=g.RGBA16F)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,mip?8:1,f,W,H);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t};
const fbo=(...t)=>{const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);t.forEach((x,i)=>g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,x,0));g.drawBuffers(t.map((_,i)=>g.COLOR_ATTACHMENT0+i));return f};
const ref=tex(1,g.RGBA8),aux=tex(0),col=tex(1),hgt=tex(0);const fp=fbo(col,hgt);g.viewport(0,0,W,H);
const view={uO:[x0,y0],uS:[wh*W/H,wh],uR:[W,H],uT:T};
const hd=`#version 300 es
precision highp float;uniform vec2 uO,uS,uR,uJ;uniform float uT,uK;out vec4 o;
${scene}
void main(){vec4 x;vec3 c=scene(uO+uS*(floor(gl_FragCoord.xy)+uJ)/uR,uT,x);`;
const A=mk(full,hd+'o=vec4(c,uK);}'),A2=mk(full,hd+'o=x;}');
if(mode==='aux'||mode==='ref'){const V=mk(full,`#version 300 es
precision highp float;uniform vec2 uO,uS,uR;uniform float uT;out vec4 o;
${scene}
void main(){vec4 x;vec3 c=scene(uO+uS*gl_FragCoord.xy/uR,uT,x);o=${mode==='ref'?'vec4(c,1)':'vec4(fract(x.r/3.14159265+.5),clamp(x.g,0.,1.),0,1)'};}`);g.bindFramebuffer(g.FRAMEBUFFER,null);U(V,view);g.drawArrays(g.TRIANGLES,0,3);return c.toDataURL('image/png')}
const f1=fbo(ref),f2=fbo(aux);const tiles=(f,P,o)=>{g.bindFramebuffer(g.FRAMEBUFFER,f);U(P,{...view,...o});g.enable(g.SCISSOR_TEST);for(let y=0;y<H;y+=240){g.scissor(0,y,W,240);g.drawArrays(g.TRIANGLES,0,3);g.finish()}g.disable(g.SCISSOR_TEST)};
[[.25,.25],[.75,.75],[.75,.25],[.25,.75]].forEach((uJ,i)=>{if(i){g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ZERO)}tiles(f1,A,{uJ,uK:1/(i+1)})});g.disable(g.BLEND);tiles(f2,A2,{uJ:[.5,.5],uK:1});
g.bindTexture(g.TEXTURE_2D,ref);g.generateMipmap(g.TEXTURE_2D);
const B=mk(full,`#version 300 es
precision highp float;uniform sampler2D r;uniform vec2 uR;layout(location=0)out vec4 o;layout(location=1)out vec4 a;void main(){vec3 c=textureLod(r,gl_FragCoord.xy/uR,5.).rgb;o=vec4(mix(c,vec3(.80,.70,.56),.30),1);a=vec4(.2,0,0,1);}`);
g.bindFramebuffer(g.FRAMEBUFFER,fp);U(B,{uR:[W,H]});g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,ref);g.drawArrays(g.TRIANGLES,0,3);
const P=mk(`#version 300 es
precision highp float;precision highp int;uniform vec2 uO,uS,uR,uZ;uniform float uL,uW,uLen,uKeep,uGain;uniform sampler2D r,x;out vec2 q;out vec3 k;flat out vec4 sd;
float hh(uint n){n=(n^61u)^(n>>16);n*=9u;n^=n>>4;n*=0x27d4eb2du;n^=n>>15;return float(n)/4294967296.;}
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){uint id=uint(gl_InstanceID)+uint(uL)*7919u;vec2 w=vec2(float(id*3242174889u)/4294967296.,float(id*2447445414u)/4294967296.)*uZ;w.x+=-.1;w.y+=-.05;
 vec2 t=(w-uO)/uS;gl_Position=vec4(9,9,9,1);if(t.x<-.06||t.x>1.06||t.y<-.06||t.y>1.06)return;
 float px=uW*uR.y/uS.y;float lod=max(log2(px)-.6,0.);vec3 c=textureLod(r,t,lod).rgb;vec4 a=textureLod(x,t,0.);
 float s1=hh(id),s2=hh(id+91u),s3=hh(id+177u),s4=hh(id+311u);
 float d=length(textureLod(r,t,max(lod-1.,0.)).rgb-textureLod(r,t,lod+2.).rgb);
 float fine=smoothstep(.06,.34,a.g);float keep=uKeep*(uL<1.5?1.:mix(uL<2.5?.55:.12,1.,fine))+uGain*d*mix(.75,1.,fine);if(s4>keep)return;
 vec2 e=vec2(max(px*.8,1.))/uR;float gx=lu(textureLod(r,t+vec2(e.x,0),lod).rgb)-lu(textureLod(r,t-vec2(e.x,0),lod).rgb),gy=lu(textureLod(r,t+vec2(0,e.y),lod).rgb)-lu(textureLod(r,t-vec2(0,e.y),lod).rgb);
 float gm=length(vec2(gx,gy));float ang=a.r+(s1-.5)*.55;if(gm>.05){float ga=atan(gx,-gy);ang=mix(ang,abs(ga-ang)>1.57?ga-3.1416*sign(ga-ang):ga,smoothstep(.05,.13,gm));}
 float hl=uLen*(.6+.8*s2)*mix(1.,.55,smoothstep(.45,1.,a.g)),hw=uW*.5*(.65+.7*s3);
 vec2 v=vec2(gl_VertexID==0||gl_VertexID==2||gl_VertexID==3?-1.:1.,gl_VertexID<2||gl_VertexID==3?-1.:1.);if(gl_VertexID==0)v=vec2(-1,-1);if(gl_VertexID==1)v=vec2(1,-1);if(gl_VertexID==2)v=vec2(-1,1);if(gl_VertexID==3)v=vec2(-1,1);if(gl_VertexID==4)v=vec2(1,-1);if(gl_VertexID==5)v=vec2(1,1);
 vec2 m=v*vec2(hl*.5,hw*1.6);mat2 R=mat2(cos(ang),sin(ang),-sin(ang),cos(ang));w+=R*m;t=(w-uO)/uS;gl_Position=vec4(t*2.-1.,0,1);q=v*vec2(1.,1.6);
 float L=lu(c);if(s2>.86)c=mix(c,textureLod(r,t+vec2(s1-.5,s3-.5)*(uL>2.5?.006:.05),lod+1.).rgb,.6);
 c+=(s3-.5)*.075;c+=mix(vec3(-.018,-.004,.03),vec3(.026,.010,-.022),smoothstep(.3,.75,L+(s1-.5)*.6))*1.15;c+=(vec3(s1,s4/max(keep,.001),s2)-.5)*.034;k=c;sd=vec4(s1,s2,s3,(s1-.5)*.8);}`,`#version 300 es
precision highp float;in vec2 q;in vec3 k;flat in vec4 sd;layout(location=0)out vec4 o;layout(location=1)out vec4 a;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float u=q.x,v=q.y+sd.w*(u*u-.35);float b=vn(vec2(v*6.+sd.x*40.,u*1.6+sd.y*30.))*.65+vn(vec2(v*13.+sd.z*70.,u*2.6))*.35;
 float end=1.-smoothstep(.72,1.,abs(u)+.22*(b-.5));float ed=1.-smoothstep(.78,1.02,abs(v)+.25*(b-.5));float dry=smoothstep(.0,.28,b+.62-.75*smoothstep(-.1,1.,u));
 float al=end*ed*dry;if(al<.02)discard;o=vec4(k*(.955+.09*b),al*.94);a=vec4(.30+.55*b+.22*smoothstep(.45,.85,abs(v))*(1.-smoothstep(.85,1.,abs(v))),0,0,al*.9);}`);
g.useProgram(P);g.bindFramebuffer(g.FRAMEBUFFER,fp);g.uniform1i(g.getUniformLocation(P,'r'),0);g.uniform1i(g.getUniformLocation(P,'x'),1);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,aux);g.activeTexture(g.TEXTURE0);
g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
const Z=[5.2,1.1];const layers=[[.050,.200,1,0,5],[.026,.120,.9,0,4],[.0135,.066,.62,2.6,4],[.0072,.034,.26,4.6,5],[.0038,.0175,.20,5.5,6],[.0021,.0095,.12,5,7]];
layers.forEach(([w,l,keep,gain,cov],i)=>{const n=Math.round(Z[0]*Z[1]/(w*l)*cov);U(P,{uO:view.uO,uS:view.uS,uR:[W,H],uZ:Z,uL:i,uW:w,uLen:l,uKeep:keep,uGain:gain});if(w*H/wh<1.1)return;g.drawArraysInstanced(g.TRIANGLES,0,6,n);g.finish()});
g.disable(g.BLEND);
const F=mk(full,`#version 300 es
precision highp float;uniform sampler2D r,x;uniform vec2 uR,uO,uS;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 u=gl_FragCoord.xy/uR,e=1./uR;vec3 c=textureLod(r,u,0.).rgb;float s=uR.y/uS.y/1200.;
 float a=texture(x,u+vec2(-e.x,e.y)*1.2).r-texture(x,u+vec2(e.x,-e.y)*1.2).r;
 vec2 w=(uO+uS*u)*1200.*.40;float weave=(sin(w.x*3.14)*sin(w.y*3.14))*.5;
 c*=1.+clamp(a*.20,-.09,.10)+weave*.010;c+=max(a-.18,0.)*.10;c+=(h2(gl_FragCoord.xy)-.5)*.010;
 float L=dot(c,vec3(.3,.59,.11));c=mix(vec3(L),c,.86);c=mix(c,vec3(.93,.90,.84),.07);o=vec4(c,1);}`);
g.bindFramebuffer(g.FRAMEBUFFER,null);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,hgt);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,col);U(F,{uR:[W,H],uO:view.uO,uS:view.uS});g.uniform1i(g.getUniformLocation(F,'r'),0);g.uniform1i(g.getUniformLocation(F,'x'),1);g.drawArrays(g.TRIANGLES,0,3);
return c.toDataURL('image/png')},{scene,W:+W,H:+H,x0:+x0,y0:+y0,wh:+wh,T:+T,mode});
await writeFile(out,Buffer.from(url.split(',')[1],'base64'));await b.close();
