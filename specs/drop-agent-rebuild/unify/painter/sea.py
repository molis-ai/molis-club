# 海报上那张画：阴天的海边，一个人背对着我们。也是搭出来再画的，不用照片。
# blender -b --factory-startup --python sea.py -- '{"out":"/tmp/sea"}'
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
A=dict(out='/tmp/sea',w=1000,spp=48); A.update(json.loads(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else {})
mat('sand',2,0xdcd3bf,noise=.05,nscale=1.4,stretch=(.35,1,1),rough=.95); mat('wet',2,0xa9aca4,noise=.05,nscale=2,rough=.35,spec=.5)
mat('sea',2,0x5b8b92,noise=.10,nscale=1.2,stretch=(.18,1,1),rough=.6,spec=.25); mat('foam',2,0xf2efe4,rough=.9,emit=.12); mat('deep',2,0x40717c,noise=.08,nscale=.9,stretch=(.1,1,1),rough=.7,spec=.2)
mat('coat',4,0x2f3440,rough=.95); mat('hair',4,0x2a2220,rough=.8); mat('skin',4,0xc99a7c); mat('scarf',4,0xb4583a,rough=.95)
def strip(y0,y1,m,z0=0.,z1=0.,wob=0.,seed=0,n=80,x=30):
    X=np.linspace(-x,x,n); r=np.random.default_rng(seed); p=r.uniform(0,6,4); f=lambda s:wob*(np.sin(X*.35+p[0]*s)+.6*np.sin(X*.9+p[1])+.35*np.sin(X*2.3+p[2]*s))
    v=[(a,y0+b,z0) for a,b in zip(X,f(1))]+[(a,y1+b,z1) for a,b in zip(X,f(1.3))]; put(mesh('s',v,[(i,i+1,n+i+1,n+i) for i in range(n-1)],m,False))
put(mesh('g',[(-60,-6,0),(60,-6,0),(60,7.4,0),(-60,7.4,0)],[(0,1,2,3)],'sand',False))
strip(5.2,7.6,'wet',.004,.005,.16,3); strip(6.4,400,'sea',.01,.02,.18,4); strip(24,900,'deep',.03,.05,.7,5,x=300)
# 一道道浪：每道浪一条白边，近处厚远处薄
for i,(y,w,s) in enumerate([(6.5,.22,.24),(7.9,.12,.32),(9.4,.30,.34),(13.5,.34,.45),(21.,.30,.6),(36,.35,.9)]):
    strip(y,y+w,'foam',.03,.05,s,20+i,x=60,n=160)
    if i==2: X=np.linspace(-60,60,160); strip(y+.1,y+.9,'sea',.03,.20,s,20+i,x=60,n=160); strip(y+.9,y+1.2,'foam',.20,.20,s,20+i,x=60,n=160)
def person():
    fx,fy=.10,5.1
    lathe([(0,0),(.21,.02),(.20,.30),(.175,.62),(.20,.84),(.19,.90),(.165,.965),(.09,1.02),(.06,1.05),(0,1.05)],'coat',(fx,fy,.42),s=(1,.72,1))
    for s in(-1,1): tube([(fx+s*.07,fy,.46),(fx+s*.07,fy+.01,.03)],.052,'coat',10,.045); tube([(fx+s*.10,fy,1.385),(fx+s*.185,fy+.01,1.30),(fx+s*.225,fy+.03,1.05),(fx+s*.185,fy+.08,.84)],.050,'coat',12,.040)
    lathe([(0,0),(.075,.01),(.085,.045),(.06,.075),(0,.08)],'scarf',(fx,fy,1.40)); lathe([(0,0),(.075,.03),(.098,.10),(.095,.17),(.055,.225),(0,.235)],'hair',(fx,fy,1.45)); tube([(fx-.02,fy-.07,1.44),(fx-.10,fy-.07,1.36),(fx-.19,fy-.03,1.33)],.026,'scarf',8,.014)
def lighthouse(): # 网页那份材料的配图：同一片海，走到灯塔
    mat('grass',2,0x7f8f62,noise=.12,nscale=1.2); mat('rock',4,0x8a8378,noise=.15,nscale=3); mat('white',4,0xf1ece0,rough=.6); mat('red',4,0xa84f39,rough=.5); mat('glass',4,0xf6d99a,emit=.6)
    n=60; r=np.random.default_rng(4); X=np.linspace(-1,1,n)
    for y,h,x0,w,m in((30,3.4,9.5,15,'grass'),(27,1.6,8.5,14,'rock')):
        H=h*np.clip(1-np.abs(X)**2.2,0,1)*(1+.12*np.sin(X*9+y)+.05*r.normal(size=n)); put(mesh('hill',[(x0+a*w/2,y,-.2) for a in X]+[(x0+a*w/2,y+3,b) for a,b in zip(X,H)],[(i,i+1,n+i+1,n+i) for i in range(n-1)],m))
    L=(8.6,31,2.9); lathe([(0,0),(.95,0),(.68,5.2),(.95,5.25),(.95,5.5),(0,5.5)],'white',L); lathe([(.60,5.5),(.60,6.5),(0,6.5)],'glass',L); lathe([(.80,6.5),(0,7.3)],'red',L); lathe([(.845,2.0),(.785,3.1)],'red',L)
lighthouse() if A.get('scene')=='coast' else person()
sun((-.5,-.45,.62),0xfff0dc,2.1,.25); world(0xcfd9dc,.95)
shoot(A['out'],A['w'],1.42,A['spp'],(-.55,-3.6,1.62),(-.55,6,1.20),40.) if A.get('scene')!='coast' else shoot(A['out'],A['w'],1.5,A['spp'],(-1.2,-3.6,2.1),(3.6,20,2.7),34.)
