# 一间安静的画室，从早到晚。墙上是装框的原件，画架上是正在临摹的副本。
# blender -b --factory-startup --python studio.py -- '{"out":"dir","view":"hero","poster":"贴图目录"}'
# 单位是米。墙在 y=0，人站在 y 的负方向。左墙的窗朝东，右墙的窗朝西，所以光从左走到右。
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
A=dict(out='/tmp/studio',view='hero',poster='',w=1300,spp=72); A.update(json.loads(sys.argv[sys.argv.index('--')+1]))
# 每张底图要什么，都写在 views.json。先说好网页上的纸放在哪，再倒推人站在哪、画架摆在哪。
J=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'views.json'))); G=J['views'][A['view']]
V=dict(pins=1,**{k:v for k,v in J['base'][A['view'].split('-')[0]].items() if k!='pins'}); V['pins']=J['base'][A['view'].split('-')[0]].get('pins',1); V.update({k:A[k] for k in('hour','copy','pins') if k in A}); H=V['hour']
OSHOW=A.get('orig',V['orig'])
PW,PH=.80,.80/.848; OX,OZ=-1.67,1.315; EYE=1.4; EY=-.62
N_,H_,DIST=G['n'],G['h'],G.get('dist',5.6); ox,oy,ow=G['orig']; cx_,cy_,cw_=G['copy']
K=ow/PW; CX=OX-(ox+ow/2-N_/2)/K; VP=oy+ow/.848/2-(EYE-OZ)*K; MID=EYE-(H_/2-VP)/K
F=K*DIST/(DIST+EY-.0135); CW=cw_/F; CH=CW/.848; EX=CX+(cx_+cw_/2-N_/2)/F; BZ=EYE-(cy_+cw_/.848/2-VP)/F-CH/2; ES=CW/.708
tex=lambda n: os.path.join(A['poster'],n+'.png')
mat('wall',1,0xaab7c6,noise=.045,nscale=1.7); mat('dado',1,0xc3c8cd,noise=.04,nscale=2.5); mat('trim',5,0xd3d6d8,noise=.03,nscale=5,rough=.5); mat('ceil',1,0xd9dadb)
mat('floor',7,0x8c6b50,noise=.20,nscale=4,stretch=(5,.5,1),rough=.38,spec=.45); mat('gap',7,0x4d3a2d); mat('sash',5,0xe4e2dc,rough=.5)
mat('walnut',4,0x5d4132,noise=.16,nscale=14,stretch=(1,1,4),rough=.4,spec=.45); mat('gilt',4,0xb8924f,rough=.35,spec=.6); mat('mount',6,0xf1ead9,rough=.95)
mat('beech',4,0xb98f63,noise=.14,nscale=10,stretch=(6,6,1),rough=.55); mat('beechd',4,0x8f6a48,noise=.14,nscale=10,rough=.6); mat('linen',6,0xe9dfca,noise=.05,nscale=60,rough=.95); mat('canvasback',6,0xc9b493,noise=.07,nscale=40,rough=.95)
mat('china',4,0xeceae2,rough=.2,spec=.6); mat('blue',4,0x4f6d93,rough=.3,spec=.5); mat('jar',4,0x9fb4b2,rough=.12,spec=.7); mat('tin',4,0x8c9296,rough=.35,spec=.6); mat('rag',1,0xd9b9a0,noise=.12,nscale=12); mat('smock',1,0x6d7f98,noise=.08,nscale=8)
mat('bristle',4,0x4a3a2e,rough=.9); mat('handle',4,0xc2683d,rough=.4); mat('handle2',4,0x46586e,rough=.4); mat('handle3',4,0xd7b06a,rough=.4)
mat('stem',3,0x7a6f4d,rough=.8); mat('leaf',3,0x8a9a72,trans=.35,rough=.7); mat('kraft',6,0xc7a67b,noise=.06,nscale=25,rough=.9); mat('paper',6,0xf4eee0,rough=.9); mat('ink',6,0x3a3a42,rough=.9); mat('line',6,0x8d8f97,rough=.9); mat('string',6,0xa8583c)
mat('brass',4,0xb58a49,rough=.3,spec=.7); mat('shade',4,0x3e5563,rough=.5); mat('bulb',4,0xffe2ad,emit=9. if H=='night' else 0.); mat('book1',4,0x9a5a45,noise=.05); mat('book2',4,0x50697a,noise=.05); mat('book3',4,0xd2b47d,noise=.05)
for n,c in(('p1',0xb7553a),('p2',0x5b8b92),('p3',0xe0b254),('p4',0xf0ede2),('p5',0x3f5578),('p6',0x7c8a56)): mat(n,4,c,rough=.35,spec=.5)
for n in('en','zh','half','pencil'): mat('t_'+n,6,image=tex(n),rough=.9,spec=.1)

# ---------- 房间 ----------
W2,D,HH=3.6,-7.4,3.3
quad=lambda v,m,uv=None: put(mesh('q',v,[(0,1,2,3)],m,False,uv=[(0,0),(1,0),(1,1),(0,1)] if uv else None))
quad([(-W2,0,0),(W2,0,0),(W2,0,HH),(-W2,0,HH)],'wall'); quad([(-W2,D,HH),(W2,D,HH),(W2,0,HH),(-W2,0,HH)],'ceil')
n=19; bw=2*W2/n
quad([(-W2,D,-.004),(W2,D,-.004),(W2,0,-.004),(-W2,0,-.004)],'gap')
for i in range(n): x=-W2+(i+.5)*bw; box((x,D/2,-.01),(bw-.006,-D,.02),'floor')
quad([(-W2,-.012,0),(W2,-.012,0),(W2,-.012,.66),(-W2,-.012,.66)],'dado')
box((0,-.022,.09),(2*W2,.03,.18),'trim',bev=.006); box((0,-.026,.672),(2*W2,.045,.036),'trim',bev=.010); box((0,-.018,2.72),(2*W2,.03,.05),'trim',bev=.008)
for i in range(9): # 护墙板的线脚
    x=-W2+(i+.5)*.8; w,h=.62,.36
    for dx,dz,a,b in((0,h/2,w,.016),(0,-h/2,w,.016),(-w/2,0,.016,h),(w/2,0,.016,h)): box((x+dx,-.020,.42+dz),(a+.0,.016,b),'trim',bev=.004)
wy0,wy1,wz0,wz1=-3.5,-1.35,.72,2.86
for sg in(-1,1): # 两面侧墙，各一扇高窗
    X=sg*W2; q=lambda y0,y1,z0,z1: quad([(X,y0,z0),(X,y1,z0),(X,y1,z1),(X,y0,z1)],'wall')
    q(D,wy0,0,HH); q(wy1,0,0,HH); q(wy0,wy1,0,wz0); q(wy0,wy1,wz1,HH)
    for y in np.linspace(wy0,wy1,4): box((X,y,(wz0+wz1)/2),(.07,.07 if y in(wy0,wy1) else .034,wz1-wz0),'sash')
    for z in np.linspace(wz0,wz1,5): box((X,(wy0+wy1)/2,z),(.07,wy1-wy0,.07 if z in(wz0,wz1) else .034),'sash')
    box((X-sg*.10,(wy0+wy1)/2,wz0-.03),(.24,wy1-wy0+.16,.04),'sash',bev=.006); box((X-sg*.02,D/2,.09),(.03,-D,.18),'trim')

# ---------- 原件：装框，挂在墙上，一整天都在这里 ----------
def sheet(cx,y,cz,w,h,m,rot=0.,lift=0.):
    return put(mesh('sheet',[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,-lift,h/2),(-w/2,-lift,h/2)],[(0,1,2,3)],m,False,uv=[(0,0),(1,0),(1,1),(0,1)]),(cx,y,cz),(0,rot,0))
def frame(cx,cz,w,h,mw=.050,fw=.036,dep=.040):
    box((cx,-.012,cz),(w+2*mw,.012,h+2*mw),'mount'); a,b=w+2*mw,h+2*mw
    for dx,dz,p,q in((0,b/2+fw/2,a+2*fw,fw),(0,-b/2-fw/2,a+2*fw,fw),(-a/2-fw/2,0,fw,b),(a/2+fw/2,0,fw,b)): box((cx+dx,-dep/2-.004,cz+dz),(p,dep,q),'walnut',bev=.008)
    for dx,dz,p,q in((0,b/2-.004,a,.009),(0,-b/2+.004,a,.009),(-a/2+.004,0,.009,b),(a/2-.004,0,.009,b)): box((cx+dx,-.028,cz+dz),(p,.02,q),'gilt')
frame(OX,OZ,PW,PH); sheet(OX,-.0195,OZ,PW,PH,'t_en' if OSHOW else 'paper')
# 画框灯
tube([(OX,-.02,OZ+PH/2+.13),(OX,-.10,OZ+PH/2+.20),(OX,-.22,OZ+PH/2+.19)],.008,'brass',8); box((OX,-.235,OZ+PH/2+.175),(.34,.045,.035),'brass',(.5,0,0),bev=.012)

# ---------- 画架和副本 ----------
# 画架站在墙前面一点，近大远小。副本小一圈，画面上就和原件一样大。
def easel(x,y,z0,copy):
    q=ES; top=z0+CH+.30*q+.06
    bar=lambda a,b,r=.019: tube([a,((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),b],r*q**.5,'beech',4)
    for sg in(-1,1): bar((x+sg*.46*q,y+.035,0),(x+sg*.10*q,y+.075,top))
    bar((x,y+.60,0),(x,y+.11,top-.12)); box((x,y+.085,top/2+.12),(.052*q,.030,top-.16),'beech',bev=.004)
    box((x,y+.035,z0*.53),(.70*q,.035,.055),'beech',bev=.005); box((x,y-.02,z0-.028),(.86*q,.105,.034),'beech',bev=.006); box((x,y-.068,z0-.004),(.86*q,.012,.030),'beechd')
    if copy!='none':
        box((x,y,z0+CH/2),(CW,.024,CH),'linen'); box((x,y-.004,z0+CH+.026),(.10*q,.05,.045),'beechd',bev=.006)
        if copy!='blank': sheet(x,y-.0135,z0+CH/2,CW,CH,'t_'+copy)
    else: box((x,y+.01,z0+.30),(.10*q,.05,.045),'beechd',bev=.006)
easel(EX,EY,BZ,V['copy'])

# ---------- 高凳：颜料、笔筒、抹布 ----------
SX,SY,SZ=EX+.94*max(ES,1),-.92,.66
lathe([(0,0),(.175,0),(.185,.010),(.185,.026),(.175,.036),(0,.036)],'beech',(SX,SY,SZ-.036))
for a in(.6,2.2,3.7,5.3): tube([(SX+.13*math.cos(a),SY+.13*math.sin(a),SZ-.03),(SX+.17*math.cos(a),SY+.17*math.sin(a),SZ*.5),(SX+.21*math.cos(a),SY+.21*math.sin(a),0)],.015,'beech',8,.012)
a=np.linspace(0,2*PI,26); tube([(SX+.178*math.cos(t),SY+.178*math.sin(t),.24) for t in a],.009,'beechd',6)
def brushes(x,y,z,n,seed,m='jar',s=1.):
    r=np.random.default_rng(seed); lathe([(0,.003),(.040,.003),(.045,.02),(.045,.115),(.048,.12),(.042,.12),(.040,.025),(0,.02)],m,(x,y,z),s=s)
    for i in range(n):
        a=i/n*2*PI+r.normal()*.3; l=r.uniform(.24,.33)*s; b=np.array([x-.018*math.cos(a)*s,y-.018*math.sin(a)*s,z+.02]); d=np.array([math.cos(a)*r.uniform(.12,.34),math.sin(a)*r.uniform(.12,.3),1.]); d/=np.linalg.norm(d); q=lambda k:tuple(b+d*k)
        tube([q(0),q(l*.45),q(l*.8)],.0045*s,('handle','handle2','handle3','beech')[i%4],6,.0055*s); tube([q(l*.8),q(l*.85),q(l*.9)],.0062*s,'tin',6); tube([q(l*.9),q(l*.96),q(l*1.06)],.0078*s,'bristle',6,.0025*s)
brushes(SX+.06,SY+.05,SZ,9,3)
lathe([(0,.0),(.105,.0),(.108,.006),(0,.008)],'beechd',(SX-.07,SY-.05,SZ+.002),s=(1.15,.8,1))
for i,(p,dx,dy) in enumerate((('p1',-.15,-.03),('p2',-.12,.01),('p3',-.07,.025),('p4',-.02,.02),('p5',-.10,-.09),('p6',-.03,-.085))): lathe([(0,0),(.015,.001),(.012,.008),(0,.011)],p,(SX+dx,SY+dy,SZ+.010),n=14)

# ---------- 靠墙的几张空画框，背面朝外 ----------
def leaning(x,w,h,t,seed):
    r=np.random.default_rng(seed); y=-.10-t; tilt=.16+.02*r.normal(); o=[]; c,s=math.cos(tilt),math.sin(tilt); q=lambda dx,dz,dy=0:(x+dx,y-h*s*.0+(dz)*s-.10+dy,dz*c+.01)
    box(q(0,h/2),(w,.006,h),'canvasback',(-tilt,0,0))
    for dx,dz,a,b in((0,h-.02,w,.04),(0,.02,w,.04),(-w/2+.02,h/2,.04,h),(w/2-.02,h/2,.04,h),(0,h/2,w,.034)): box(q(dx,dz,-.014),(a,.018,b),'beech',(-tilt,0,0))
leaning(-2.70,.78,.62,.10,1); leaning(-2.42,.56,.46,.20,2); leaning(2.72,.62,.80,.06,3)

# ---------- 靠右墙的长桌：花瓶、书、卷好的副本 ----------
TX,TY,TZ=max(1.75,SX+1.03),-.44,.70; box((TX,TY,TZ-.018),(1.62,.56,.036),'beech',bev=.006); box((TX,TY+.02,TZ-.09),(1.46,.44,.10),'beechd')
for sx in(-1,1):
    for sy in(-1,1): box((TX+sx*.72,TY+sy*.21,(TZ-.04)/2),(.052,.052,TZ-.04),'beech',bev=.004)
lathe([(0,.002),(.045,.002),(.070,.05),(.072,.10),(.040,.17),(.026,.21),(.034,.235),(.028,.235),(.020,.21),(0,.19)],'china',(TX+.52,TY+.05,TZ)); lathe([(.0705,.045),(.0745,.06),(.0750,.075),(.0722,.09)],'blue',(TX+.52,TY+.05,TZ))
def branch(b,seed,h):
    r=np.random.default_rng(seed); d=np.array([r.normal()*.10,r.normal()*.05,h]); pts=[tuple(np.array(b)+d*t+np.array([.05*math.sin(t*3+seed),0,0])*t) for t in np.linspace(0,1,7)]; tube(pts,.0045,'stem',6,.0018)
    for i in range(15):
        t=.30+.70*i/14; p=np.array(b)+d*t+np.array([.05*math.sin(t*3+seed),0,0])*t; a=(i%2*2-1)*(.9+.3*r.normal()); L=.075*(1.15-t*.5); w=L*.36; u=np.array([math.sin(a),-.25+r.normal()*.25,.55*math.cos(a)+.25]); u/=np.linalg.norm(u); v=np.cross(u,[0,1,.3]); v/=np.linalg.norm(v)
        put(mesh('leaf',[p,p+u*L*.45+v*w,p+u*L,p+u*L*.45-v*w],[(0,1,2,3)],'leaf',False))
for i,h in enumerate((.50,.62,.44,.55)): branch((TX+.52+.006*i,TY+.05,TZ+.20),i+4,h)
for i,(m,w,r_) in enumerate((('book2',.25,.08),('book3',.22,-.10),('book1',.19,.16))): box((TX+.18,TY+.03,TZ+.016+i*.032),(w,.17,.030),m,(0,0,r_),bev=.003); box((TX+.18,TY+.028,TZ+.016+i*.032),(w-.012,.172,.022),'paper',(0,0,r_))
def roll(x,y,z,l,rz,m='paper'):
    c,s=math.cos(rz),math.sin(rz); tube([(x-c*l/2,y-s*l/2,z),(x,y,z),(x+c*l/2,y+s*l/2,z)],.026,m,20); a=np.linspace(0,2*PI,18)
    for k in(-.12,.12): tube([(x+c*k*l*2-s*.028*math.cos(t),y+s*k*l*2+c*.028*math.cos(t),z+.028*math.sin(t)) for t in a],.0028,'string',5)
for i,(dx,dy,z,rz) in enumerate(((-.42,-.10,.027,.05),(-.44,-.035,.027,-.03),(-.40,-.07,.074,.10))): roll(TX+dx,TY+dy,TZ+z,.52,rz)
brushes(TX-.06,TY+.12,TZ,7,8,'china',1.05)

# ---------- 钉在墙上的几张小样：同一份，变成几种样子 ----------
def pin(cx,cz,w,m,rot,seed):
    h=w/.848; sheet(cx,-.006,cz,w,h,m,rot,.012); lathe([(0,0),(.008,.001),(.008,.006),(0,.009)],'p1' if seed%2 else 'p5',(cx,-.012,cz+h/2-.018),rot=(PI/2,0,0),n=12); return h
def written(cx,cz,w,rot,rows,bars=False):
    h=pin(cx,cz,w,'paper',rot,rows); c,s=math.cos(rot),math.sin(rot)
    for i in range(rows):
        z=h*.34-i*h*.66/max(rows-1,1); l=(.42 if i==0 else (.76,.70,.74,.5)[i%4])*w; x=-w*.40+l/2; t=.013 if i==0 else .006; g=lambda x,z:(cx+c*x+s*z,-.016,cz-s*x+c*z)
        box(g(x,z),(l,.001,t*(w/.24)),'ink' if i==0 else 'line',(0,rot,0))
        if bars and i in(1,3,5): box((g(-w*.18,z)[0],-.018,g(-w*.18,z)[2]),(w*.30,.001,.017),'ink',(0,rot,0))
if V.get('pins',1): pin(1.02,1.42,.31,'t_zh',-.03,1); written(1.44,1.50,.25,.035,8); written(1.80,1.40,.25,-.025,8,True); pin(2.17,1.51,.27,'t_half',.03,2); written(2.52,1.41,.23,-.04,6)

# ---------- 光 ----------
WL,WR=(-W2+.05,(wy0+wy1)/2,(wz0+wz1)/2),(W2-.05,(wy0+wy1)/2,(wz0+wz1)/2)
if H=='morning': sun((-.80,-.44,.30),0xffd29a,10.5); area(WL,(0,-1,1.2),2.0,0xdce7f4,74,2.0); area(WR,(0,-1,1.2),2.0,0xdbe4ee,24,2.0); world(0xccd6e2,.66)
if H=='forenoon': sun((-.85,-.36,.205),0xffe9c8,9.5); area(WL,(0,-1,1.2),2.0,0xe8eef3,72,2.0); area(WR,(0,-1,1.2),2.0,0xe3e9ef,30,2.0); world(0xd5dbe2,.62)
if H=='noon': sun((.80,-.42,.30),0xffeccd,9.0); area(WL,(0,-1,1.2),2.0,0xe6edf3,80,2.0); area(WR,(0,-1,1.2),2.0,0xeef1f3,60,2.0); world(0xdde3e8,.78)
if H=='dusk': sun((.80,-.62,.25),0xff9a55,7.2); area(WR,(0,-1,1.2),2.0,0xf4cdb4,52,2.0); area(WL,(0,-1,1.2),2.0,0x9fabd0,30,2.0); area((OX+.9,-2.6,1.9),(OX,0,OZ),1.2,0xffd9bd,13.); world(0xb0afc8,.50)
if H=='night':
    area(WL,(0,-1,1.0),2.0,0x6f86bd,15,2.0); area(WR,(0,-1,1.0),2.0,0x6f86bd,11,2.0); world(0x5a6a94,.17)
    area((OX,-.30,OZ+PH/2+.17),(OX,0,OZ-.10),.34,0xffc987,7.5,.05); area((OX,-.8,2.6),(OX,-.4,0),.5,0xffbf80,5.)
shoot(A['out'],A['w'],N_/H_,A['spp'],(CX,-DIST,EYE),None,36*DIST*K/N_,(0,(MID-EYE)*K/N_),clear=False)
