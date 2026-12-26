# 海岸长卷的场景。全部由这份脚本建出来，没有外来模型和贴图。
# blender -b --factory-startup --python coast.py -- '{"out":"dir","hour":"morning","u":[-1.26,1.26],"v":[-0.165,0.255],"h":700,"spp":48}'
# 人站在山坡上，从东看到西：左边清晨，右边黄昏。镜头是圆柱展开，所以能一直摊开成长卷。
import bpy, sys, json, math, os
import numpy as np, time
T00=time.time()
def log(*a): print('[%5.1fs]'%(time.time()-T00),*a,flush=True)
from mathutils import Vector, Matrix
A=dict(out='/tmp/coast',hours=['morning','day','dusk'],u=[-1.26,1.26],v=[-.165,.255],h=700,spp=48,train=True,trainAt=.50,only='',seat=False)
A.update(json.loads(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else {})
EYE=32.; rng=np.random.default_rng(7); D=math.pi/180

# ---------- 噪声 ----------
_p=np.random.default_rng(3).permutation(256); _p=np.concatenate([_p,_p,_p])
_g=np.array([[math.cos(a),math.sin(a)] for a in np.linspace(0,2*math.pi,32,endpoint=False)])
def pn(x,y):
    xi=np.floor(x).astype(np.int64);yi=np.floor(y).astype(np.int64);xf=x-xi;yf=y-yi;xi&=255;yi&=255
    f=lambda t:t*t*t*(t*(t*6-15)+10)
    def c(ix,iy,dx,dy):
        g=_g[_p[_p[(xi+ix)&255]+((yi+iy)&255)]&31];return g[...,0]*dx+g[...,1]*dy
    u=f(xf);v=f(yf);a=c(0,0,xf,yf);b=c(1,0,xf-1,yf);d=c(0,1,xf,yf-1);e=c(1,1,xf-1,yf-1)
    return ((a+(b-a)*u)*(1-v)+(d+(e-d)*u)*v)*1.5
def fbm(x,y,o=5,g=.5):
    s=0;a=1;n=0
    for i in range(o): s=s+a*pn(x+i*17.3,y-i*9.1);n+=a;a*=g;x,y=1.6*x+1.2*y,-1.2*x+1.6*y
    return s/n
def ridged(x,y,o=6,g=.5):
    s=0;a=1;n=0;w=1
    for i in range(o):
        r=(1-np.abs(pn(x+i*31.7,y+i*11.9)))**2;s=s+a*r*w;w=np.clip(r*1.6,0,1);n+=a;a*=g;x,y=1.6*x+1.2*y,-1.2*x+1.6*y
    return s/n
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*t
def hexc(h): # sRGB -> linear
    c=np.array([(h>>16&255),(h>>8&255),h&255])/255.;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def polar(td,r): return r*math.sin(td*D),r*math.cos(td*D)

# ---------- 地形 ----------
SH_T=np.array([-90,-74,-60,-48,-38,-30,-23,-17,-10,0,10,18,23,30,37,44,50,58,64,69,74,90.])
SH_R=np.array([900,760,640,560,520,455,395,250,170,150,158,205,330,345,262,205,250,318,300,215,150,120.])
CL_C=np.array([14,14,12,8,4,4,15,12,6,5,6,12,17,15,5,4,9,16,17,13,9,8.])
_tg=np.linspace(-95,95,1901);_kw=np.exp(-(np.arange(-60,61)*.1/2.1)**2);_kw/=_kw.sum()
def lerp(t,xs,ys):
    f=np.interp(_tg,xs,ys);f=np.convolve(np.pad(f,60,mode='edge'),_kw,'valid');return np.interp(t,_tg,f)
def shore(t): 
    s=np.interp(t,SH_T,SH_R); 
    return s+9*fbm(t*.33,t*0+2.,4)+5*pn(t*1.7,t*0+8.)
LINE_A=np.array(polar(-23.5,352.)); LINE_B=np.array(polar(26.5,268.)); DECK=20.
def along(x,y):
    d=LINE_B-LINE_A;L=np.hypot(*d);d=d/L;s=(x-LINE_A[0])*d[0]+(y-LINE_A[1])*d[1];n=-(x-LINE_A[0])*d[1]+(y-LINE_A[1])*d[0];return s,n,L
def height(x,y):
    r=np.hypot(x,y);t=np.arctan2(x,y)/D;R=shore(t);s=R-r
    cl=lerp(t,SH_T,CL_C)
    base=(EYE-6.-cl)*np.exp(-np.clip(r-18,0,None)/lerp(t,[-74,-58,-40,-20,0,20,36,58,74],[330,300,165,130,92,120,150,190,130]))
    h=mix(0,cl,ss(-3,13,s))*np.clip(1-np.exp(-np.clip(s,0,None)/30),0,1)+base*ss(-4,60,s)
    g=lambda td,rr,a,wt,wr:a*np.exp(-((t-td)/wt)**2-((r-rr)/wr)**2)
    h=h+(g(-56,118,5.5,9,42)+g(-66,250,21,15,130)+g(-47,430,27,13,120)+g(-31,440,10,9,90)+g(-23.5,380,15,6,55)+g(27,300,16,6.5,50)+g(35,140,1.5,7,40)+g(57,262,10,7.5,60)+g(66,190,4,8,50))*ss(-2,40,s)
    n=fbm(x*.011,y*.011,5);h=h+(n*7*ss(60,240,r)+fbm(x*.05,y*.05,4)*1.3*ss(30,110,r))*ss(-2,45,s)
    h=np.where(s<0,np.maximum(-6,s*.25-.6),np.maximum(h,.35*ss(0,4,s)))
    # 铁路两头的路堑
    a,b,L=along(x,y);on=np.where((a<6)|(a>L-6),1,0)*(1-ss(4,16,np.abs(b)))*ss(-160,-20,-np.maximum(-a,a-L))
    h=mix(h,np.minimum(h,DECK-1.2)*1.,on*(h>DECK-1.2))
    # 房子坐平
    for (px,py,rad) in PADS:
        d=np.hypot(x-px,y-py);k=1-ss(rad,rad*1.9,d);h=mix(h,PADS[(px,py,rad)],k)
    return h
PADS={}
def H1(x,y): return float(height(np.array([x*1.]),np.array([y*1.]))[0])
STUDIO=polar(-58.5,98.);SHOP=polar(35.5,122.);LIGHT=polar(58.2,236.);SCREEN=polar(50.6,172.)
for p,rad in ((STUDIO,13.),(SHOP,13.),(LIGHT,12.),(SCREEN,8.)):
    z=H1(*p);PADS[(p[0],p[1],rad)]=z
PATH=np.array([(-80,60),(-66,70),(-60,82),(-54,92),(-47,130),(-41,190),(-37,262),(-32,318),(-27,322),(-22,262),(-18,178),(-13,112),(-5,78),(4,68),(14,72),(24,88),(31,104),(36,111),(42,128),(48,152),(53,178),(56.5,210),(58.4,226)],float)
def smooth_path(p,n=2400):
    k=np.linspace(0,len(p)-1,n);i=np.clip(k.astype(int),0,len(p)-2);f=k-i;P=lambda j:p[np.clip(j,0,len(p)-1)]
    a,b,c,d=P(i-1),P(i),P(i+1),P(i+2);f=f[:,None]
    q=.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f**2+(-a+3*b-3*c+d)*f**3);return q
_q=smooth_path(PATH);PX=_q[:,1]*np.sin(_q[:,0]*D);PY=_q[:,1]*np.cos(_q[:,0]*D)
def dpath(x,y):
    out=np.full(x.shape,1e9)
    fx=x.ravel();fy=y.ravel();o=out.ravel()
    # 按角度找附近的路点，够准也快
    t=np.arctan2(fx,fy)/D;order=np.argsort(_q[:,0]);tq=_q[order,0]
    for w in range(-60,61,3):
        j=order[np.clip(np.searchsorted(tq,t)+w,0,len(tq)-1)];o=np.minimum(o,np.hypot(fx-PX[j],fy-PY[j]))
    return o.reshape(x.shape)

# ---------- 材质 ----------
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def mat(name,kind,color=None,rough=.9,vcol=False,noise=.0,nscale=1.,emit=None,trans=0.,spec=.15,brick=0):
    m=bpy.data.materials.new(name);m.pass_index=kind;m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough;b.inputs['Specular IOR Level'].default_value=spec
    src=None
    if vcol: a=nt.nodes.new('ShaderNodeAttribute');a.attribute_name='Col';src=a.outputs['Color']
    if color is not None: c=nt.nodes.new('ShaderNodeRGB');c.outputs[0].default_value=(*color,1);src=c.outputs[0]
    if noise:
        g=nt.nodes.new('ShaderNodeNewGeometry');t=nt.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=nscale;t.inputs['Detail'].default_value=5;nt.links.new(g.outputs['Position'],t.inputs['Vector'])
        r=nt.nodes.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=.3;r.inputs['From Max'].default_value=.7;r.inputs['To Min'].default_value=1-noise;r.inputs['To Max'].default_value=1+noise;nt.links.new(t.outputs['Fac'],r.inputs['Value'])
        x=nt.nodes.new('ShaderNodeVectorMath');x.operation='SCALE';nt.links.new(src,x.inputs[0]);nt.links.new(r.outputs['Result'],x.inputs['Scale']);src=x.outputs[0]
    if brick:
        tc=nt.nodes.new('ShaderNodeTexCoord');sx=nt.nodes.new('ShaderNodeSeparateXYZ');cx=nt.nodes.new('ShaderNodeCombineXYZ');ad=nt.nodes.new('ShaderNodeMath');nt.links.new(tc.outputs['Object'],sx.inputs[0]);nt.links.new(sx.outputs['X'],ad.inputs[0]);nt.links.new(sx.outputs['Y'],ad.inputs[1]);nt.links.new(ad.outputs[0],cx.inputs[0]);nt.links.new(sx.outputs['Z'],cx.inputs[1]);bk=nt.nodes.new('ShaderNodeTexBrick');nt.links.new(cx.outputs[0],bk.inputs['Vector']);bk.inputs['Scale'].default_value=1.;bk.inputs['Brick Width'].default_value=1.7;bk.inputs['Row Height'].default_value=.72;bk.inputs['Mortar Size'].default_value=.07
        bk.inputs['Color1'].default_value=(1.10,1.07,1.02,1);bk.inputs['Color2'].default_value=(.74,.76,.80,1);bk.inputs['Mortar'].default_value=(.52,.48,.46,1);mm=nt.nodes.new('ShaderNodeVectorMath');mm.operation='MULTIPLY';nt.links.new(src,mm.inputs[0]);nt.links.new(bk.outputs['Color'],mm.inputs[1]);src=mm.outputs[0]
        st=nt.nodes.new('ShaderNodeTexNoise');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.42,.42,.07);nt.links.new(tc.outputs['Object'],mp.inputs['Vector']);nt.links.new(mp.outputs[0],st.inputs['Vector']);st.inputs['Scale'].default_value=1.;mr=nt.nodes.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=.42;mr.inputs['From Max'].default_value=.68;mr.inputs['To Min'].default_value=1.08;mr.inputs['To Max'].default_value=.62;nt.links.new(st.outputs['Fac'],mr.inputs['Value']);m2=nt.nodes.new('ShaderNodeVectorMath');m2.operation='SCALE';nt.links.new(src,m2.inputs[0]);nt.links.new(mr.outputs[0],m2.inputs['Scale']);src=m2.outputs[0]
    if src is not None: nt.links.new(src,b.inputs['Base Color'])
    if emit: b.inputs['Emission Color'].default_value=(*emit[0],1);GLOW.append((b.inputs['Emission Strength'],dict(zip(('morning','day','dusk','night','blue'),(*emit[1],emit[1][3]*.62)))))
    return m
GLOW=[]
# 编号：1 海 2 草地 3 树 4 房子 5 山 6 路 7 火车 8 船 9 桥
M=dict(sea=None,land=mat('land',2,vcol=True),hill=mat('hill',5,vcol=True),
  lime=mat('lime',9,hexc(0xdcc6a2),noise=.16,nscale=.22,brick=1),limed=mat('limed',9,hexc(0xb79f80),noise=.22,nscale=.3),
  stone=mat('stone',5,hexc(0x9a9285),noise=.38,nscale=1.3),tuft=mat('tuft',2,hexc(0x8f8a48),noise=.45,nscale=.35),tuftd=mat('tuftd',2,hexc(0x66733a),noise=.45,nscale=.35),tufty=mat('tufty',2,hexc(0xc0a662),noise=.35,nscale=.35),
  wallw=mat('wallw',4,hexc(0xeee2cd),noise=.07,nscale=.6),wallo=mat('wallo',4,hexc(0xe2c394),noise=.09,nscale=.6),wallp=mat('wallp',4,hexc(0xdfb79c),noise=.09,nscale=.6),wallg=mat('wallg',4,hexc(0xcfc7b4),noise=.1,nscale=.6),
  roof=mat('roof',4,hexc(0xa8583c),noise=.22,nscale=1.1),roofd=mat('roofd',4,hexc(0x8a5547),noise=.22,nscale=1.1),slate=mat('slate',4,hexc(0x66686f),noise=.18,nscale=1.1),
  win=mat('win',4,hexc(0x3c4650),rough=.25,spec=.5,emit=(hexc(0xffc36a),(0,0,.9,5.))),shut=mat('shut',4,hexc(0x5e7f7a)),wood=mat('wood',4,hexc(0x8a6a4c),noise=.25,nscale=1.4),woodl=mat('woodl',4,hexc(0xc9a274),noise=.2,nscale=1.6),
  white=mat('white',4,hexc(0xf6efe2),noise=.05,nscale=.5),red=mat('red',4,hexc(0x94402f)),dark=mat('dark',4,hexc(0x3a3533)),lamp=mat('lamp',4,hexc(0xfff0c0),emit=(hexc(0xffd98a),(.4,.4,5.,14.))),
  cloth=mat('cloth',4,hexc(0xfaf6ec),emit=(hexc(0xfaf0dc),(0,0,.35,1.8))),
  trc=mat('trc',7,hexc(0xeadfc6)),trb=mat('trb',7,hexc(0x2f5a63)),trw=mat('trw',7,hexc(0x2b3338),rough=.2,spec=.6,emit=(hexc(0xffcf86),(0,0,1.2,4.))),trr=mat('trr',7,hexc(0x8b8d8c)),trd=mat('trd',7,hexc(0x2c2a2a)),tro=mat('tro',7,hexc(0xc4683c)),
  hull=mat('hull',8,hexc(0xe9e2d2)),hulld=mat('hulld',8,hexc(0x3f5a66)),hullr=mat('hullr',8,hexc(0x8d4a3a)),sail=mat('sail',8,hexc(0xf4ead4)),sailr=mat('sailr',8,hexc(0xc77a52)),
  leaf=mat('leaf',3,hexc(0x47572f),noise=.32,nscale=.5),leafy=mat('leafy',3,hexc(0x737233),noise=.32,nscale=.5),leafd=mat('leafd',3,hexc(0x2d4032),noise=.3,nscale=.5),leafo=mat('leafo',3,hexc(0x8a6a34),noise=.3,nscale=.5),bark=mat('bark',3,hexc(0x5a4738)))
s=bpy.data.materials.new('sea');s.pass_index=1;s.use_nodes=True;nt=s.node_tree;b=nt.nodes['Principled BSDF'];M['sea']=s
b.inputs['Base Color'].default_value=(*hexc(0x2f5f6d),1);b.inputs['Roughness'].default_value=.16;b.inputs['IOR'].default_value=1.33
g=nt.nodes.new('ShaderNodeNewGeometry');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,1);nt.links.new(g.outputs['Position'],mp.inputs['Vector']);prev=None
for sc,st,ds in ((.035,.7,9.),(.17,.55,2.2),(.6,.35,.5)):
    t=nt.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=sc;t.inputs['Detail'].default_value=4;nt.links.new(mp.outputs[0],t.inputs['Vector']);bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=st;bp.inputs['Distance'].default_value=ds;nt.links.new(t.outputs['Fac'],bp.inputs['Height'])
    if prev: nt.links.new(prev.outputs[0],bp.inputs['Normal'])
    prev=bp
nt.links.new(prev.outputs[0],b.inputs['Normal'])

def mesh(name,v,f,mats,mi=None,col=None,smooth=False):
    me=bpy.data.meshes.new(name);v=np.asarray(v,np.float32);me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel())
    if isinstance(f,np.ndarray):
        k=f.shape[1];me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel().astype(np.int32));me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype=np.int32));me.polygons.foreach_set('loop_total',np.full(len(f),k,np.int32))
    else:
        ls=np.cumsum([0]+[len(q) for q in f[:-1]]).astype(np.int32);fl=np.array([i for q in f for i in q],np.int32);me.loops.add(len(fl));me.loops.foreach_set('vertex_index',fl);me.polygons.add(len(f));me.polygons.foreach_set('loop_start',ls);me.polygons.foreach_set('loop_total',np.array([len(q) for q in f],np.int32))
    for m in (mats if isinstance(mats,(list,tuple)) else [mats]): me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index',np.asarray(mi,np.int32))
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    me.update();me.validate()
    if col is not None:
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.concatenate([col,np.ones((len(col),1))],1).astype(np.float32).ravel())
    return me
def put(me,loc=(0,0,0),rot=0,sc=1.,tilt=0): 
    o=bpy.data.objects.new(me.name,me);o.location=loc;o.rotation_euler=(tilt,0,rot);o.scale=(sc,)*3 if np.isscalar(sc) else sc;bpy.context.scene.collection.objects.link(o);return o
class B: # 积木
    def __init__(s): s.v=[];s.f=[];s.m=[];s.mats=[]
    def mi(s,m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def add(s,v,f,m): n=len(s.v);s.v+=[tuple(p) for p in v];s.f+=[[n+i for i in q] for q in f];s.m+=[s.mi(M[m])]*len(f)
    def box(s,c,d,m,rz=0):
        x,y,z=[q/2 for q in d];co,si=math.cos(rz),math.sin(rz);p=[(a*x,b*y,e*z) for e in(-1,1) for b in(-1,1) for a in(-1,1)]
        s.add([(c[0]+a*co-b*si,c[1]+a*si+b*co,c[2]+e) for a,b,e in p],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m)
    def cyl(s,c,r0,r1,h,m,n=20,cap=True):
        v=[(c[0]+r*math.cos(2*math.pi*i/n),c[1]+r*math.sin(2*math.pi*i/n),c[2]+z) for r,z in((r0,0),(r1,h)) for i in range(n)]
        s.add(v,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+([list(range(2*n-1,n-1,-1))[::-1]] if cap else []),m)
    def gable(s,c,w,d,e,rh,wall,roof,over=.5,th=.28): # 长边沿 x，屋脊沿 x
        x,y=w/2,d/2;cx,cy,cz=c
        s.add([(cx-x,cy-y,cz),(cx+x,cy-y,cz),(cx+x,cy+y,cz),(cx-x,cy+y,cz),(cx-x,cy-y,cz+e),(cx+x,cy-y,cz+e),(cx+x,cy+y,cz+e),(cx-x,cy+y,cz+e),(cx-x,cy,cz+e+rh),(cx+x,cy,cz+e+rh)],[(0,1,5,4),(2,3,7,6),(1,2,6,9,5),(3,0,4,8,7)],wall)
        k=rh/y;X=x+over;Y=y+over
        for sg in(-1,1):
            p=[(cx-X,cy+sg*Y,cz+e-k*over),(cx+X,cy+sg*Y,cz+e-k*over),(cx+X,cy,cz+e+rh),(cx-X,cy,cz+e+rh)];q=[(a,b_,z+th) for a,b_,z in p]
            s.add(p+q,[(4,5,6,7) if sg<0 else (7,6,5,4),(0,3,2,1) if sg<0 else (1,2,3,0),(0,1,5,4),(1,2,6,5),(3,0,4,7)],roof)
    def done(s,n): return mesh(n,s.v,s.f,s.mats,s.m)
def windows(b,cx,cy,w,d,z,n,side,ww=.95,wh=1.35,sh=True):
    for i in range(n):
        x=cx-w/2+w*(i+.5)/n;y=cy+side*(d/2+.03);b.box((x,y,z),(ww,.08,wh),'win');b.box((x,y+side*.02,z-wh/2-.08),(ww+.3,.16,.12),'white')
        if sh:
            for k in(-1,1): b.box((x+k*(ww/2+.27),y+side*.03,z),(.46,.07,wh),'shut')
def house(i,wall,roof,w,d,st,wing):
    b=B();e=st*2.75+.4;b.gable((0,0,-3),w,d,e+3,d*.33,wall,roof)
    for side in(-1,1):
        for k in range(st): windows(b,0,0,w*.92,d,1.75+2.75*k,max(2,int(w/2.7)),side)
        b.box((w*.12,side*(d/2+.04),1.05),(1.1,.1,2.1),'wood')
    for sx in(-1,1):
        for k in range(st):
            for y in(-.22,.22): b.box((sx*(w/2+.03),y*d,1.75+2.75*k),(.08,.9,1.3),'win')
    b.box((w*.28,d*.12,e+d*.33+.35),(.75,.75,1.7),wall);b.box((w*.28,d*.12,e+d*.33+1.25),(.95,.95,.18),roof)
    if wing: b.gable((-w*.5-w*.17,-.6,-3),w*.36,d*.72,e*.62+3,d*.22,wall,roof);windows(b,-w*.67,-.6,w*.3,d*.72,1.6,1,-1)
    return b.done('house%d'%i)

# ---------- 树 ----------
import bmesh
def ico(n):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=n,radius=1);v=np.array([x.co[:] for x in bm.verts]);f=np.array([[q.index for q in x.verts] for x in bm.faces]);bm.free();return v,f
I2=ico(2)
def rotz(a,p=0): # 先压低枝头，再转向
    ca,sa,cp,sp_=math.cos(a),math.sin(a),math.cos(p),math.sin(p);return np.array([[ca*cp,-sa,ca*sp_],[sa*cp,ca,sa*sp_],[-sp_,0,cp]])
def clump(blobs,seed,rough=.22,leaves=2200,size=.15,trunk=None,mat='leaf'):
    r=np.random.default_rng(seed);V=[];F=[];n=0;mi=[];IV,IF=I2
    for q in blobs:
        c,s=q[0],q[1];d=pn(IV[:,0]*1.9+seed+c[0]*3,IV[:,1]*1.9+IV[:,2]*1.7+c[2]*2)*rough+pn(IV[:,0]*4.3+c[1]*5,IV[:,2]*4.3+IV[:,1]*3+seed)*rough*.6
        v=IV*(1+d)[:,None]*np.array(s)
        if len(q)>2: v=v@q[2].T
        v=v+np.array(c);V.append(v);F.append(IF+n);n+=len(v);mi+=[0]*len(IF)
    a=np.concatenate(V);pick=a[r.integers(0,len(a),leaves)];o=r.normal(size=(leaves,3,3))*size;tv=(pick[:,None]+o).reshape(-1,3);V.append(tv);F.append(np.arange(leaves*3).reshape(-1,3)+n);n+=len(tv);mi+=[0]*leaves
    if trunk:
        h,w=trunk;k=8;an=np.arange(k)*2*math.pi/k;t0=np.stack([np.cos(an)*w,np.sin(an)*w,an*0-1.5],1);t1=np.stack([np.cos(an)*w*.55+.12,np.sin(an)*w*.55,an*0+h],1);V+=[t0,t1];q=[[n+i,n+(i+1)%k,n+k+(i+1)%k] for i in range(k)]+[[n+i,n+k+(i+1)%k,n+k+i] for i in range(k)];F.append(np.array(q));mi+=[1]*len(q)
    return mesh('tree',np.concatenate(V),np.concatenate(F),[M[mat],M['bark']],mi,smooth=True)
def broad(seed,mat):
    r=np.random.default_rng(seed);b=[];lobes=[((0,0,5.6),(2.2,2.2,2.3))]
    for i in range(5): a=i*1.26+r.uniform(-.5,.5);q=r.uniform(1.2,2.1);lobes.append(((q*math.cos(a),q*math.sin(a),r.uniform(3.7,6.8)),(r.uniform(1.2,1.9),)*2+(r.uniform(1.,1.6),)))
    for (c,s) in lobes:
        b.append((c,tuple(x*.74 for x in s)))
        for j in range(15): # 小叶丛铺在每一团的表面
            d=r.normal(size=3);d/=np.linalg.norm(d);d[2]=abs(d[2])*.9-.25;k=r.uniform(.30,.62);b.append((tuple(np.array(c)+d*np.array(s)*r.uniform(.72,1.02)),(k*1.25,k*1.25,k*.8)))
    return clump(b,seed,rough=.3,leaves=3200,size=.13,trunk=(4.6,.27),mat=mat)
def spruce(seed,mat):
    r=np.random.default_rng(seed);b=[((0,0,5.8),(.34,.34,5.))]
    for k in range(15):
        z=1.3+k*.72;R_=2.35*(1-k/15.6)**.85*r.uniform(.86,1.1);m=max(4,int(8-k*.25))
        for j in range(m): a=j/m*6.283+k*.9+r.uniform(-.25,.25);q=R_*r.uniform(.8,1.12);b.append(((q*.52*math.cos(a),q*.52*math.sin(a),z-q*.20),(q*.56,q*.20+.08,.13+q*.045),rotz(a,.40+r.uniform(-.1,.12))))
    return clump(b,seed,rough=.35,leaves=3600,size=.11,trunk=(3,.2),mat=mat)
def pine(seed,mat): # 伞松
    r=np.random.default_rng(seed);b=[]
    for i in range(46): a=r.uniform(0,6.28);q=3.9*math.sqrt(r.uniform(0,1));k=r.uniform(.5,.95);b.append(((q*math.cos(a)+.4,q*math.sin(a),9.9+r.uniform(-.35,.75)-.075*q*q),(k*1.35,k*1.35,k*.55)))
    return clump(b,seed,rough=.34,leaves=4200,size=.13,trunk=(9.8,.27),mat=mat)
def cyp(seed):
    r=np.random.default_rng(seed);b=[]
    for i in range(46): k=r.uniform(0,1);a=r.uniform(0,6.28);w=1.0*math.sin(math.pi*(.14+.80*k))**.8;b.append(((w*.55*math.cos(a),w*.55*math.sin(a),.8+k*9.6),(.42*w+.12,.42*w+.12,.85)))
    return clump(b,seed,rough=.25,leaves=1800,size=.09,trunk=(1.5,.16),mat='leafd')
def bush(seed,mat): 
    r=np.random.default_rng(seed);return clump([((r.uniform(-1.7,1.7),r.uniform(-1.2,1.2),r.uniform(.3,1.2)),(r.uniform(.4,.8),)*2+(r.uniform(.35,.6),)) for i in range(22)],seed,rough=.3,leaves=1500,size=.10,mat=mat)
T_B=[broad(1,'leaf'),broad(2,'leafy'),broad(3,'leaf'),broad(4,'leafd'),broad(5,'leafo')];T_S=[spruce(11,'leafd'),spruce(12,'leafd')];T_P=[pine(21,'leafd'),pine(22,'leaf')];T_C=[cyp(31)];T_U=[bush(41,'leaf'),bush(42,'leafy'),bush(43,'leafd')]

# ---------- 摆房子 ----------
def face(td): return -td*D # 正面朝人
b=B();W=15.;Dp=7.5 # 工作室：长房子，一头是整面北窗
b.gable((0,0,-3),W,Dp,6.6,3.1,'wallw','roof',.7);b.gable((W*.5+3.0,.4,-3),6.4,6.2,5.9,2.5,'wallo','roofd',.5)
for k in range(4): b.box((-W/2+2.0+k*1.75,-Dp/2-.05,2.0),(1.5,.12,2.9),'win')
b.box((-W/2+4.6,-Dp/2-.1,3.6),(7.3,.24,.2),'dark');b.box((-W/2+4.6,-Dp/2-.1,.5),(7.3,.24,.2),'dark')
for k in range(5): b.box((-W/2+1.1+k*1.75,-Dp/2-.1,2.05),(.14,.24,3.1),'dark')
b.box((3.0,-Dp/2-.05,1.15),(1.15,.14,2.3),'shut');windows(b,W*.33,0,3.,Dp,1.9,1,-1);windows(b,W*.5+3.0,.4,5.,6.2,1.6,2,-1)
b.box((3.6,1.,7.4),(.9,.9,2.),'wallw');b.box((3.6,1.,8.45),(1.1,1.1,.2),'roof')
for k in range(5): b.box((-W/2+.6+k*1.95,-Dp/2-3.2,1.3),(.16,.16,2.6),'wood')
b.box((-W/2+4.5,-Dp/2-3.2,2.65),(8.4,.18,.18),'wood')
for k in range(12): b.box((-W/2+.7+k*.7,-Dp/2-1.6,2.78),(.09,3.5,.12),'wood')
b.box((-W/2+4.4,-Dp/2-1.9,.75),(3.2,1.1,.1),'woodl')
for k in(-1,1): b.box((-W/2+4.4+k*1.3,-Dp/2-1.9,.36),(.1,.9,.72),'wood');b.box((-W/2+4.4+k*.9,-Dp/2-3.,.45),(.9,.36,.08),'woodl')
put(b.done('studio'),(*STUDIO,H1(*STUDIO)),face(-58.5)+.32)
b=B() # 作坊：木板房，天窗，门开着，木料堆在外面
b.gable((0,0,-3),14.,8.5,7.,3.2,'wood','slate',.7);b.box((-2.4,-4.3,1.75),(3.7,.16,3.5),'dark');b.box((-5.3,-4.5,1.75),(2.0,.12,3.5),'woodl');b.box((.4,-4.5,1.75),(1.9,.12,3.5),'woodl');windows(b,4.4,0,4.,8.5,2.,2,-1,1.2,1.4,False)
for k in(-1,1): b.box((k*2.6,-2.1,5.95),(2.6,2.0,.18),'win')
for sx in(-1,1): b.box((sx*7.03,0,2.),(.1,2.2,1.5),'win')
for r_ in range(4):
    for k in range(5-r_): b.box((9.6+k*.62+r_*.31,-1.,.3+r_*.42),(.55,6.5,.36),'woodl',0)
b.box((-9.2,-3.4,.75),(2.6,.9,.14),'woodl');b.box((-9.2,-3.4,.36),(2.2,.6,.7),'wood');b.box((4.,2.6,6.6),(.5,.5,2.6),'slate')
put(b.done('shop'),(*SHOP,H1(*SHOP)),face(35.5)-.28)
b=B() # 灯塔
b.cyl((0,0,-2),4.3,4.0,3.2,'wallg',28);b.cyl((0,0,1.2),2.75,1.85,18.6,'white',32);b.cyl((0,0,19.8),2.0,2.75,.7,'white',32);b.cyl((0,0,20.5),2.75,2.75,.25,'dark',32)
for i in range(18): a=i/18*2*math.pi;b.box((2.6*math.cos(a),2.6*math.sin(a),21.25),(.07,.07,1.1),'dark')
for z in(21.3,21.8):
    for i in range(18): a=(i+.5)/18*2*math.pi;b.box((2.57*math.cos(a),2.57*math.sin(a),z),(.06,.95,.06),'dark',a)
b.cyl((0,0,20.7),1.35,1.35,2.6,'lamp',16)
for i in range(8): a=i/8*2*math.pi;b.box((1.42*math.cos(a),1.42*math.sin(a),22.),(.1,.1,2.7),'dark',a)
b.cyl((0,0,23.3),1.85,.35,1.5,'red',24);b.cyl((0,0,24.8),.12,.05,1.3,'dark',6)
for z,a in((5,-1.75),(10.,-1.4),(15,-1.75)): rr=2.75-.9*(z-1.2)/18.6;b.box((rr*math.cos(a),rr*math.sin(a),z),(.3,.8,1.25),'win',a)
b.box((0,-2.9,2.3),(1.1,.5,2.3),'shut')
b.gable((8.5,1.,-3),9.,6.,6.,2.3,'wallw','roof',.5);windows(b,8.5,1.,8.,6.,1.6,3,-1);b.box((11,1.4,5.6),(.7,.7,1.6),'wallw')
put(b.done('light'),(*LIGHT,H1(*LIGHT)),face(58.2))
b=B() # 草坡上的幕布，周六放映
b.box((0,0,4.6),(9.6,.10,5.4),'cloth')
for k in(-1,1): b.box((k*5.,0,3.7),(.2,.2,8.),'wood');b.box((k*5.,1.7,2.4),(.12,.12,5.6),'wood')
b.box((0,0,7.5),(10.2,.18,.18),'wood')
SZ=H1(*SCREEN);put(b.done('screen'),(*SCREEN,SZ-.4),face(50.6)+.55)
for r_ in range(4):
    for k in range(7):
        a=face(50.6)+.55;lx=(k-3)*1.35+rng.normal()*.15;ly=-7.5-r_*1.7;x=SCREEN[0]+lx*math.cos(a)-ly*math.sin(a);y=SCREEN[1]+lx*math.sin(a)+ly*math.cos(a);b=B();b.box((0,0,.16),(.72,.72,.32),['wallp','tro','shut','wallw'][(k+r_)%4],rng.uniform(-.3,.3));put(b.done('cushion'),(x,y,H1(x,y)))
kinds=[('wallw','roof',9,6.6,2,0),('wallo','roof',11,7,2,1),('wallp','roofd',8,6.4,3,0),('wallg','slate',10,7,2,0),('wallw','roofd',12,7,2,1),('wallo','roofd',8,6,3,0),('wallw','slate',9,6.4,2,0),('wallp','roof',12,7.4,1,1)]
HM=[house(i,*k) for i,k in enumerate(kinds)];HOUSES=[]
tries=0
while len(HOUSES)<62 and tries<9000: # 镇子沿坡摆，不能叠
    tries+=1;t=rng.normal(-32.,5.2);r=rng.uniform(262,455);x,y=polar(t,r);st=float(shore(np.array([t]))[0]-r)
    if st<16 or not -44<t<-24.5: continue
    if any(math.hypot(x-a,y-c)<11.8 for a,c in HOUSES): continue
    if dpath(np.array([x]),np.array([y]))[0]<6.5: continue
    al,bb,L=along(np.array([x]),np.array([y]));
    if al[0]>-60 and abs(bb[0])<11: continue
    HOUSES.append((x,y));z=min(H1(x+dx,y+dy) for dx in(-4,4) for dy in(-3,3));put(HM[rng.integers(len(HM))],(x,y,z+.25),face(t)+rng.choice([0,0,.25,-.3,1.57])+rng.normal()*.09,rng.uniform(.92,1.12))
for t,r,k in((-68,150,1),(-71,158,3),(-49,205,0),(-51.5,214,4),(24.5,238,1),(41.5,196,2),(44,208,0),(62.5,206,6)): # 散落的几户
    x,y=polar(t,r)
    if float(shore(np.array([t*1.]))[0])-r>10: HOUSES.append((x,y));put(HM[k],(x,y,min(H1(x+dx,y+dy) for dx in(-4,4) for dy in(-3,3))+.3),face(t)+rng.normal()*.4)
b=B();b.gable((0,0,-3),17,8.5,10.5,4.6,'wallw','roofd',.5);b.box((-10.6,0,5.5),(5.4,5.4,17),'wallw');b.box((-10.6,0,14.2),(6.,6.,.5),'wallo');b.cyl((-10.6,0,14.4),4.15,.05,9.5,'slate',4);b.cyl((-10.6,0,23.8),.09,.05,1.7,'dark',5)
for k in range(4): b.box((-5+k*3.6,-4.3,4.4),(1.05,.12,3.3),'win')
b.box((-10.6,-2.75,11.),(1.5,.12,2.4),'dark');b.box((-10.6,-2.75,2.2),(1.8,.12,3.2),'wood')
CH=polar(-33.4,372.);put(b.done('church'),(*CH,H1(*CH)),face(-33.4)+.12);HOUSES.append(CH)
b=B();b.box((0,0,-.5),(46,4.5,4.),'limed');b.box((-22,0,1.),(3.,5.,6.),'limed') # 码头
mx,my=polar(-25.2,300);put(b.done('mole'),(mx,my,0),face(-25)-.75)

# ---------- 高架桥和火车 ----------
def viaduct():
    b=B();L=float(np.hypot(*(LINE_B-LINE_A)));n=17;sp=L/n;pw=3.3;w=5.4;spring=DECK-2.6-(sp-pw)/2;R=(sp-pw)/2
    for i in range(n):
        x0=i*sp;cx=x0+sp/2;an=np.linspace(math.pi,0,17);ax=cx+R*np.cos(an);az=spring+R*np.sin(an);top=DECK-1.
        for y,rev in((-w/2,False),(w/2,True)):
            xs=[x0]+list(ax)+[x0+sp];zs=[spring]+list(az)+[spring];v=[(x,y,z) for x,z in zip(xs,zs)]+[(x,y,top) for x in xs];k=len(xs);f=[(j,j+1,k+j+1,k+j) for j in range(k-1)];b.add(v,[q[::-1] for q in f] if rev else f,'lime')
        v=[(x,y,z) for x,z in zip(ax,az) for y in(-w/2,w/2)];b.add(v,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(16)],'limed')
        v=[(x,y,z) for x,z in zip(cx+(R+.55)*np.cos(an),spring+(R+.55)*np.sin(an)) for y in(-w/2-.14,)]+[(x,-w/2-.14,z) for x,z in zip(ax,az)];b.add(v,[(17+j,17+j+1,j+1,j) for j in range(16)],'limed')
    for i in range(n+1):
        x=i*sp;h=spring+6
        for s_,z0,z1,g in((0,-6,spring,1.),):
            p=[(x+a*(pw/2+(.35 if z<0 else 0)),c*(w/2+(.6 if z<0 else 0)),z) for z in(z0,z1) for c in(-1,1) for a in(-1,1)];b.add(p,[(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],'lime')
        b.box((x,0,spring+.02),(pw+.6,w+.6,.5),'limed')
    b.box((L/2,0,DECK-.85),(L+2,w+.7,.42),'limed');b.box((L/2,0,DECK-.55),(L+2,w+.1,.3),'lime')
    for y in(-1,1): b.box((L/2,y*(w/2+.05),DECK+.1),(L+22,.42,1.15),'lime');b.box((L/2,y*(w/2+.05),DECK+.72),(L+22,.6,.16),'limed')
    b.box((L/2,0,DECK-.45),(L+26,3.4,.3),'trr')
    for i in range(0,n+1,2): # 接触网的立柱
        x=i*sp;b.box((x,w/2-.3,DECK+3.3),(.22,.22,7.2),'dark');b.box((x,w/4-.2,DECK+6.1),(.10,w/2+.2,.12),'dark');b.box((x,w/4-.2,DECK+5.5),(.07,w/2,.07),'dark')
    return b.done('viaduct')
AX=math.atan2(*(LINE_B-LINE_A)[::-1]);VI=put(viaduct(),(*LINE_A,0),AX)
def car(k,nose=0): # 19 米一节，断面有圆角，窗一扇扇排开
    b=B();Lc=18.6;w=1.42;pr=[(-w,.95),(-w,3.12),(-w*.975,3.36),(-w*.82,3.74),(-w*.45,3.95),(0,4.02),(w*.45,3.95),(w*.82,3.74),(w*.975,3.36),(w,3.12),(w,.95)]
    st=[(-Lc/2,1,1)]+[(Lc/2,1,1)];
    if nose: st=[(-Lc/2,1,1),(Lc/2-2.6,1,1),(Lc/2-1.1,.97,.93),(Lc/2-.2,.88,.74),(Lc/2+.25,.72,.55)]
    def ring(x,sw,sh): return [(x*(1 if nose>=0 else -1),y*sw,.95+(z-.95)*sh) for y,z in pr]
    n=len(pr)
    for j in range(len(st)-1):
        r0,r1=ring(*st[j]),ring(*st[j+1])
        for i in range(n-1):
            m='trr' if 3<=i<=6 else 'trc';q=[r0[i],r1[i],r1[i+1],r0[i+1]];b.add(q,[(0,1,2,3) if nose>=0 else (3,2,1,0)],m)
    for e in((0,-1) if True else ()): r=ring(*st[e]);b.add(r,[list(range(n))],'trb' if nose else 'trd')
    for y in(-1,1):
        b.box((0,y*(w+.002),1.42),(Lc-(3.2 if nose else .1),.04,1.0),'trb')
        for i in range(9):
            x=-Lc/2+1.55+i*1.94
            if i in(2,6): b.box((x,y*(w+.005),2.15),(1.25,.05,2.25),'trb');b.box((x,y*(w+.03),2.66),(.8,.05,.95),'trw')
            elif not(nose and x*(1 if nose>0 else -1)>Lc/2-3.): b.box((x,y*(w+.005),2.62),(1.55,.05,.92),'trw')
        b.box((0,y*(w+.005),1.98),(Lc-.6,.045,.13),'tro')
    if nose: s_=1 if nose>0 else -1;b.box((s_*(Lc/2-.55),0,3.05),(1.3,2.25,.75),'trw')
    b.box((0,0,.78),(Lc-.8,2.3,.42),'trd')
    for x in(-6.3,6.3): b.box((x,0,.5),(3.2,2.2,.8),'trd')
    b.box((0,0,4.1),(5.,1.5,.28),'trr');return b.done('car')
CARS=[car(0,-1),car(1),car(2),car(3,1)];TR=[]
def train(at):
    d=(LINE_B-LINE_A);L=np.hypot(*d);d=d/L
    for i,o in enumerate(TR): s_=at*L+(i-1.5)*19.3;p=LINE_A+d*s_;o.location=(*p,DECK-.35)
if A['train']: TR=[put(c,(0,0,0),AX) for c in CARS];train(A['trainAt'])

# ---------- 船 ----------
def boat(sail,hull,seed):
    b=B();n=12;L=9.;v=[];
    for i in range(n+1):
        k=i/n;x=-L/2+L*k;w=1.35*math.sin(math.pi*min(1,.18+k*.82))**.8*(1 if k<.96 else .3);v+=[(x,-w,1.0+.35*k*k),(x,0,-.5),(x,w,1.0+.35*k*k)]
    f=[(3*i,3*i+1,3*i+4,3*i+3) for i in range(n)]+[(3*i+1,3*i+2,3*i+5,3*i+4) for i in range(n)]+[(3*i,3*i+3,3*i+5,3*i+2) for i in range(n)]
    b.add(v,f,hull);b.box((-.4,0,1.5),(2.6,1.5,.8),'white')
    if sail:
        b.cyl((.6,0,1.),.09,.05,11.5,'wood',6)
        for tip,foot,m in(((.5,.1,12.2),(-4.3,1.1,2.1),sail),((.75,-.1,10.6),(4.6,.7,1.7),sail)):
            g=6;p=[];
            for i in range(g+1):
                for j in range(g+1-i): a=i/g;c=j/g;x0=.55 if m==sail else .8;q=np.array(tip)*a+np.array(foot)*c+np.array((tip[0],0,2.0))*(1-a-c);q[1]+=1.1*4*(a*c+c*(1-a-c)+a*(1-a-c))*.5;p.append(tuple(q))
            idx=lambda i,j:sum(g+1-q for q in range(i))+j;ff=[]
            for i in range(g):
                for j in range(g-i):
                    ff.append((idx(i,j),idx(i,j+1),idx(i+1,j)))
                    if j<g-i-1: ff.append((idx(i,j+1),idx(i+1,j+1),idx(i+1,j)))
            b.add(p,ff,m)
    return b.done('boat')
BT=[boat('sail','hull',0),boat('sailr','hulld',1),boat('sail','hullr',2),boat(None,'hulld',3),boat(None,'hull',4),boat(None,'hullr',5)]
for t,r,k,a in((-14.5,620,0,.5),(-6,980,1,2.6),(3.5,540,2,.3),(13,830,0,2.9),(36,560,1,.4),(41,900,0,2.7),(47,1300,0,.4),(70.5,720,0,2.8),(66,1500,1,.5),(-20.5,1200,0,.2),(31,1500,2,2.6)): x,y=polar(t,r);put(BT[k],(x,y,0),face(t)+a,1.25,rng.normal()*.05)
for i in range(13): t=rng.uniform(-25.5,-19.5);r=rng.uniform(262,315);x,y=polar(t,r);put(BT[3+i%3],(x,y,0),face(t)+rng.uniform(-.6,.6),.8) if float(shore(np.array([t]))[0])<r-8 else None
for t,r,k in((40.6,222,4),(42.,228,3)): x,y=polar(t,r);put(BT[k],(x,y,.0),face(t)+.7,.8)

# ---------- 地面网格 ----------
def field(x,y,r,t):
    a=t*D*r/58+.55*fbm(x*.008,y*.008,3)+.2*y/60;c=r/27+.6*fbm(x*.01+9,y*.01,3);ia=np.floor(a+.5*(np.floor(c)%2));ic=np.floor(c);fa=a+.5*(ic%2)-ia;fc=c-ic
    h=np.modf(np.abs(np.sin(ia*127.1+ic*311.7)*43758.5453))[0];edge=np.minimum(np.minimum(fa,1-fa)*58,np.minimum(fc,1-fc)*27);return h,edge
def ground():
    nt_,nr=1560,580;t=np.linspace(-82,82,nt_);r=np.exp(np.linspace(math.log(17),math.log(980),nr));T,R=np.meshgrid(t,r);x=R*np.sin(T*D);y=R*np.cos(T*D);z=height(x,y)
    zr=np.gradient(z,axis=0)/np.gradient(R,axis=0);zt=np.gradient(z,axis=1)/(R*(t[1]-t[0])*D);sl=np.hypot(zr,zt)
    h,edge=field(x,y,R,T);pal=np.array([hexc(c) for c in(0x93a052,0x7f9150,0xb9ab5e,0xcdb66b,0x9aa35c,0x6f8049,0xa88f62,0xb7b56a)]);c=pal[(h*7.99).astype(int)]
    n1=fbm(x*.03,y*.03,4)[...,None];n2=fbm(x*.16,y*.16,4)[...,None];mead=mix(hexc(0x8b9550),hexc(0xb8a862),ss(-.35,.4,n1));mead=mix(mead,hexc(0x66763f),ss(.05,.5,n2)*.6);c=mix(mead,c,ss(52,96,R)[...,None]*.86);rows=(.5+.5*np.sin((R/27*27/1.9)*2*math.pi+3*fbm(x*.02,y*.02,2)))*(np.modf(h*37.)[0]>.62)*ss(60,85,R)*ss(330,190,R);c=c*(1-.26*rows[...,None]);n3=fbm(x*.55,y*.55,3)[...,None];c=mix(c,hexc(0xc2a765),ss(.10,.42,fbm(x*.045+20,y*.045,4))[...,None]*.55);c=mix(c,hexc(0x55673a),ss(.08,.36,fbm(x*.07+50,y*.07,4))[...,None]*.62);c=c*(1+.34*n2+.20*n1+.22*n3)
    wild=ss(.12,.42,fbm(x*.012+4,y*.012+4,4))[...,None];c=mix(c,hexc(0x6d7a48)*(1+.3*n2),wild*.6)
    sh=shore(T)-R;rock=(ss(.55,1.05,sl)*ss(200,20,sh+0*sl))[...,None];rc=mix(hexc(0xb39c80),hexc(0x7d6f66),ss(-.3,.4,fbm(x*.09,z*.3+y*.09,4)[...,None]));c=mix(c,rc,rock)
    sand=(ss(2.2,.7,z)*ss(-8,1,sh))[...,None];c=mix(c,hexc(0xd9c69e),sand)
    d=dpath(x,y);wd=1.05+.35*n2[...,0];k=(1-ss(wd*.75,wd*1.35,d))[...,None];c=mix(c,hexc(0xe6d2a6)*(1+.10*n2),k*.96);vg=((1-ss(wd*1.3,wd*3.5,d)))[...,None];c=mix(c,hexc(0x77803f),vg*.35*(1-k))
    v=np.stack([x,y,z],-1).reshape(-1,3);i=(np.arange(nr-1)[:,None]*nt_+np.arange(nt_-1)).ravel();f=np.stack([i,i+1,i+nt_+1,i+nt_],1);put(mesh('ground',v,f[:,::-1],M['land'],None,np.clip(c,0,1).reshape(-1,3),True))
ground();log('ground')
def range_(r0,r1,t0,t1,nt_,nr,fn,colf,name):
    t=np.linspace(t0,t1,nt_);r=np.linspace(r0,r1,nr);T,R=np.meshgrid(t,r);x=R*np.sin(T*D);y=R*np.cos(T*D);z=fn(x,y,T,R);gr=np.gradient(z,axis=0)/(r[1]-r[0]);gt=np.gradient(z,axis=1)/(R*(t[1]-t[0])*D);sl=np.hypot(gr,gt);c=colf(x,y,z,sl);v=np.stack([x,y,z],-1).reshape(-1,3);i=(np.arange(nr-1)[:,None]*nt_+np.arange(nt_-1)).ravel();f=np.stack([i,i+1,i+nt_+1,i+nt_],1);put(mesh(name,v,f[:,::-1],M['hill'],None,np.clip(c,0,1).reshape(-1,3),False))
def far(x,y,T,R):
    e=np.interp(T,[-90,-76,-62,-50,-38,-26,-14,-4,6,15,24,32],[.66,.78,.62,.80,.66,.92,1.,.80,.52,.30,.12,0]);rad=ss(4300,6900,R)*(1-.35*ss(7600,9400,R));wx=x+260*fbm(x*.0009,y*.0009,3);wy=y+260*fbm(x*.0009+5,y*.0009,3);q=ridged(wx*.00046+1.3,wy*.00046+.4,8,.56);return -40+e*rad*(150+1500*(.62*q+.38*(.5+.75*fbm(wx*.0007+7,wy*.0007,4)))**1.12)+55*fbm(x*.004,y*.004,4)*rad*e
def farc(x,y,z,sl):
    n=fbm(x*.0021,y*.0021,5);rock=mix(hexc(0x7d7280),hexc(0xb09c8c),ss(-.3,.4,n)[...,None]);low=mix(hexc(0x63705a),hexc(0x8a8a63),ss(-.2,.4,n)[...,None]);c=mix(low,rock,ss(230,560,z+160*n)[...,None]);fn=fbm(x*.009,y*.009,4);snow=ss(520,760,z+150*n)*ss(1.32,.92,sl+.45*fn);return mix(c,hexc(0xf4f1ec),snow[...,None]*.95)
range_(4100,9500,-88,34,1400,360,far,farc,'far')
def near(x,y,T,R):
    e=np.interp(T,[-90,-74,-64,-52,-44,-34,-26,-18,-13],[1.,.8,.95,.55,.8,.5,.42,.16,0]);rad=ss(1500,2150,R)*(1-.5*ss(2500,3000,R));q=ridged(x*.0016+4.1,y*.0016+2.,6);return -14+e*rad*(60+390*q**1.2)+9*fbm(x*.02,y*.02,3)*rad
def nearc(x,y,z,sl):
    n=fbm(x*.006,y*.006,5);f=fbm(x*.02,y*.02,4);c=mix(hexc(0x5d7050),hexc(0xa09d62),ss(-.05,.32,n)[...,None]);c=mix(c,hexc(0x3f5140),ss(.05,.25,f)[...,None]*.7);return mix(c,hexc(0xa39484),ss(1.05,1.75,sl)[...,None]*.6)
range_(1450,3000,-88,-12,1000,280,near,nearc,'near')
def isle(x,y,T,R): e=np.interp(T,[27,31,35,39,43,47,50],[0,.35,.9,1.,.62,.3,0]);rad=ss(2100,2700,R)*(1-ss(2900,3500,R));return -14+e*rad*(50+330*ridged(x*.0016+9.1,y*.0016+7.,6)**1.1)
log('mountains');range_(2050,3550,26,51,460,170,isle,nearc,'isle')
me=mesh('sea',[(-6e4,-6e4,0),(6e4,-6e4,0),(6e4,6e4,0),(-6e4,6e4,0)],[(0,1,2,3)],M['sea']);put(me)

# ---------- 种树 ----------
def plant():
    N=90000;t=rng.uniform(-80,80,N);r=np.sqrt(rng.uniform(30**2,700**2,N));x=r*np.sin(t*D);y=r*np.cos(t*D);s=shore(t)-r;ok=(s>5)
    t,r,x,y,s=[q[ok] for q in(t,r,x,y,s)];z=height(x,y);_,edge=field(x,y,r,t);dp=dpath(x,y);al,bb,L=along(x,y);wood=fbm(x*.012+4,y*.012+4,4)+.25*fbm(x*.05,y*.05,3);dens=ss(.16,.34,wood)*.85+(edge<2.4)*.75*ss(70,130,r)+ss(22,7,s)*.30;town=np.exp(-((t+32)/7)**2-((r-360)/110)**2);dens=dens*(1-.72*town)+.006;dens*=ss(108,165,r)
    # 视线留给主角
    for tt,rr,wt in((-58.5,98,8.5),(35.5,122,7.5),(58.2,236,6.),(50.6,172,7.)): dens*=1-.97*np.exp(-((t-tt)/wt)**2)*(r<rr+9)
    dens*=1-.97*ss(-25,-19,t)*ss(29,23,t)*(r>60);dens*=1-.86*ss(-47,-41,t)*ss(-19,-24,t)*ss(92,120,r)*(r<330);dens*=1-.9*ss(60.5,64,t)
    okk=(rng.uniform(size=len(t))<dens*.32)&(dp>3.2)&(np.abs(bb)>8)&(z>1.8);H_=np.array(HOUSES+[STUDIO,SHOP,LIGHT,SCREEN]);cnt=0
    for i in np.nonzero(okk)[0]:
        d=np.min(np.hypot(H_[:,0]-x[i],H_[:,1]-y[i]))
        if d<(12 if r[i]<260 else 6.5): continue
        k=rng.random();conif=fbm(np.array([x[i]*.006]),np.array([y[i]*.006+30]),2)[0]>.12
        if k<.16: m=T_U[rng.integers(3)];sc=rng.uniform(.8,1.4)
        elif conif and k<.72: m=T_S[rng.integers(2)];sc=rng.uniform(.55,.95)*(1-.25*(r[i]<140))
        elif town[i]>.3 and k<.5: m=T_C[0];sc=rng.uniform(.7,1.)
        else: m=T_B[min(4,int(rng.random()**1.3*5))];sc=rng.uniform(.5,.92)*(1-.22*(r[i]<140))
        put(m,(x[i],y[i],z[i]-.25),rng.uniform(0,6.28),(sc,sc,sc*rng.uniform(.88,1.15)));cnt+=1
    log('trees',cnt)
plant()
def grove(t,r,n,sp_,kinds,lo,hi,under=1.2):
    cx,cy=polar(t,r)
    for i in range(n):
        q=sp_*math.sqrt(rng.random());a=rng.uniform(0,6.28);x=cx+q*math.cos(a)*1.5;y=cy+q*math.sin(a);k=rng.uniform(lo,hi)*(1-.35*q/sp_);put(kinds[rng.integers(len(kinds))],(x,y,H1(x,y)-.3),rng.uniform(0,6.28),(k,k,k*rng.uniform(.9,1.12)),rng.normal()*.03)
    for i in range(int(n*under)):
        q=sp_*(.6+.6*rng.random());a=rng.uniform(0,6.28);x=cx+q*math.cos(a)*1.6;y=cy+q*math.sin(a);put(T_U[rng.integers(3)],(x,y,H1(x,y)-.25),a,rng.uniform(.5,1.05))
T_BB=T_B[:4]
for g_ in((-72.5,66,7,6.5,T_BB,.6,.95),(-66.5,128,9,11,T_S+T_C,.8,1.1),(-63.6,113,4,2.4,T_C,.85,1.05),(-51.2,101,5,5.,T_BB,.85,1.15),(-46.6,120,8,8.,T_BB+[T_B[4]],.65,1.),(-41.5,152,9,9.,T_BB,.6,.95),(-36.6,156,5,2.6,T_C,.8,1.05),(-29.5,150,7,8,T_BB+[T_B[4]],.55,.85),(-24.2,104,9,7.5,T_S,.62,.98),(-19.6,86,4,4.,T_S,.5,.72),(-13.8,66,6,5.5,T_BB,.42,.66),(21.8,80,4,4.6,T_P,.6,.82),(25.5,96,6,5,T_BB,.5,.8),(29.6,146,10,8,T_S,.75,1.1),(40.6,132,5,4.,T_BB,.6,.85),(43.6,148,9,8,T_S+T_BB,.75,1.12),(47.2,112,5,5.,T_BB,.42,.66),(61.8,258,6,6,T_P+T_S,.55,.8),(56.4,250,3,3.,T_S,.5,.7),(71.6,92,6,7,T_P+T_BB,.55,.8),(66.5,120,5,6,T_U,.8,1.2)): grove(*g_)
for t,r in((-60.4,92.5),(-59.2,91.5),(-56.9,88.5),(-63.4,93),(-64.2,97),(-51.9,99),(33.4,114.5),(38.4,118),(57.4,229),(59.8,231)): x,y=polar(t,r);put(T_U[int(r)%3],(x,y,H1(x,y)-.3),r,.75)
for i in range(70): # 近处的灌木和高草，成片
    c0=[-76,-69,-52,-38,-27,-9,8,17,31,45,52,63,76][i%13];t=c0+rng.normal()*3.2;r=rng.uniform(31,50);x,y=polar(t,r)
    if dpath(np.array([x]),np.array([y]))[0]>3: put(T_U[i%3],(x,y,H1(x,y)-.3),t,rng.uniform(.3,.72))
def tuft(seed,mat,n=46):
    r=np.random.default_rng(seed);v=[];f=[]
    for i in range(n):
        x,y=r.normal(size=2)*.42;h=r.uniform(.35,.95);a=r.uniform(0,6.28);w=.035;lx,ly=r.normal(size=2)*.24+np.array((.16,0));k=len(v);v+=[(x-w*math.cos(a),y-w*math.sin(a),-.1),(x+w*math.cos(a),y+w*math.sin(a),-.1),(x+lx,y+ly,h)];f.append((k,k+1,k+2))
    return mesh('tuft',v,f,M[mat])
TF=[tuft(61,'tuft'),tuft(62,'tuftd'),tuft(63,'tufty'),tuft(64,'tuftd',60)]
N=26000;t=rng.uniform(-79,79,N);r=np.sqrt(rng.uniform(26**2,122**2,N));x=r*np.sin(t*D);y=r*np.cos(t*D);s_=shore(t)-r;ds=ss(-.02,.30,fbm(x*.055+11,y*.055,4))*.75+.10;dp=dpath(x,y);ok=(rng.uniform(size=N)<ds)&(s_>4)&(dp>1.5);z=height(x,y)
for p_ in(STUDIO,SHOP): ok&=np.hypot(x-p_[0],y-p_[1])>10.5
wh=fbm(x*.03+70,y*.03,3)
for i in np.nonzero(ok)[0]: k=rng.uniform(.6,1.2);put(TF[2 if wh[i]>.16 and rng.random()<.75 else rng.integers(4)],(x[i],y[i],z[i]),rng.uniform(0,6.28),(k,k,k*rng.uniform(.8,1.25)))
log('tufts',int(ok.sum()))
N=9000;t=rng.uniform(45,72,N);r=rng.uniform(122,240,N);x=r*np.sin(t*D);y=r*np.cos(t*D);z=height(x,y);ds=ss(-.02,.30,fbm(x*.04+31,y*.04,4))*.8+.12;ok=(rng.uniform(size=N)<ds)&(shore(t)-r>5)&(dpath(x,y)>1.7)&(np.hypot(x-LIGHT[0],y-LIGHT[1])>13)&(np.hypot(x-SCREEN[0],y-SCREEN[1])>7)
for i in np.nonzero(ok)[0]: k=rng.uniform(.8,1.5);put(TF[rng.integers(4)],(x[i],y[i],z[i]),rng.uniform(0,6.28),(k*1.3,k*1.3,k))
# 露出来的石头
for t,r,n in((-50,58,6),(-31,66,5),(-7,60,6),(12,58,4),(33.5,70,5),(56,96,7),(61,130,6),(-74,46,4)):
    cx,cy=polar(t,r)
    for i in range(n):
        x=cx+rng.normal()*3.2;y=cy+rng.normal()*2.;v,f=I2;k=rng.uniform(.25,.72);v=v*(1+.62*np.round(pn(v[:,0]*1.6+i,v[:,1]*1.6+v[:,2]+t)*3)/3)[:,None]*np.array((1.5,1.,.75))*k;put(mesh('rock',v,f,M['stone']),(x,y,H1(x,y)-.12*k),rng.uniform(0,6.28))
b=B();k0=0
for lo,hi in((0,330),(1000,1180),(1600,1730),(2010,2230)):
    last=None
    for k in range(lo,hi):
        dx=PX[min(k+1,len(PX)-1)]-PX[k-1];dy=PY[min(k+1,len(PX)-1)]-PY[k-1];q=math.hypot(dx,dy)+1e-6;p=(PX[k]+dy/q*2.0,PY[k]-dx/q*2.0)
        if last is not None and math.hypot(p[0]-last[0],p[1]-last[1])<2.6: continue
        z=H1(*p);b.box((p[0]+rng.normal()*.05,p[1],z+.35+rng.normal()*.06),(.10,.10,1.05),'wood',.3)
        if last is not None and math.hypot(p[0]-last[0],p[1]-last[1])<4:
            for hh in(.45,.86):
                a=np.array([*last,lz+hh]);c_=np.array([*p,z+hh]);n_=np.array([dy/q,-dx/q,0])*.02;u_=np.array([0,0,.032]);b.add([a-n_-u_,a+n_-u_,a+n_+u_,a-n_+u_,c_-n_-u_,c_+n_-u_,c_+n_+u_,c_-n_+u_],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'wood')
        last=p;lz=z
put(b.done('fence'))

# ---------- 放下手机的地方：露台上一张木桌，一把正在做的椅子 ----------
def terrace():
    az=1.019;F=np.array([math.sin(az),math.cos(az)]);R=np.array([math.cos(az),-math.sin(az)]);rz=-az
    M['oak']=mat('oak',4,hexc(0xa98c69),noise=.16,nscale=7.);M['ash']=mat('ash',4,hexc(0xd9b98b),noise=.12,nscale=9.);M['deck']=mat('deck',4,hexc(0x9c8a72),noise=.2,nscale=2.6);M['lead']=mat('lead',4,hexc(0xc07a3c));M['grit']=mat('grit',4,hexc(0x7d5a44),noise=.2,nscale=60.)
    at=lambda f,r,z:np.array([*(F*f+R*r),z])
    b=B()
    for i in range(6): c=.70+i*.205;b.box(at(c,0,EYE-.497),(6.4,.198,.05),'oak',rz)
    for i in range(26): c=2.35+i*.245;b.box(at(c,0,EYE-1.45),(17,.232,.06),'deck',rz)
    def rod(p,q,r0,r1,m,n=18):
        p,q=np.array(p,float),np.array(q,float);d=q-p;d/=np.linalg.norm(d);u=np.cross(d,(0,0,1) if abs(d[2])<.9 else (1,0,0));u/=np.linalg.norm(u);w=np.cross(d,u);v=[tuple(c+r*(math.cos(t)*u+math.sin(t)*w)) for c,r in((p,r0),(q,r1)) for t in np.linspace(0,2*math.pi,n,endpoint=False)]
        b.add(v,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[list(range(n))[::-1],list(range(n,2*n))],m)
    # 椅子：和首屏里扫描的那张图纸是同一把，朝着海，微微侧过来
    f0,r0,z0,turn=3.25,-.98,EYE-1.42,.66
    def ch(x,y,z): # x 右，y 前
        c,q=math.cos(turn),math.sin(turn);return at(f0+y*c+x*q,r0+x*c-y*q,z0+z)
    for x in(-.27,.27):
        rod(ch(x,.25,0),ch(x,.25,.70),.019,.021,'ash');rod(ch(x,-.24,0),ch(x*.96,-.25,.46),.02,.021,'ash');rod(ch(x*.96,-.25,.46),ch(x*.92,-.36,1.14),.021,.014,'ash')
        rod(ch(x,.27,.71),ch(x*.96,-.30,.73),.027,.022,'ash');rod(ch(x,.25,.20),ch(x,-.24,.20),.012,.012,'ash')
    for z,y in((.30,.25),(.17,-.24)): rod(ch(-.27,y,z),ch(.27,y,z),.013,.013,'ash')
    for i in range(9): t=(i+.5)/9;rod(ch(-.27,.27-.54*t,.445),ch(.27,.27-.54*t,.445),.031,.031,'ash',8)
    for z in(.62,.80,.98):
        n=10;y=lambda q:-.25-.11*(z-.46)/.68-.035*math.sin(math.pi*q);p=[(ch(-.25+.5*q,y(q),z+.018*math.sin(math.pi*q))) for q in np.linspace(0,1,n+1)]
        for i in range(n):
            u=np.array((0,0,.034));w=np.array([*(F*.008),0]);v=[p[i]-u-w,p[i]+u-w,p[i]+u+w,p[i]-u+w,p[i+1]-u-w,p[i+1]+u-w,p[i+1]+u+w,p[i+1]-u+w];b.add(v,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'ash')
    # 桌上：包着砂纸的木块，一支铅笔
    b.box(at(1.62,-.47,EYE-.452),(.115,.07,.036),'grit',rz+.35);b.box(at(1.62,-.47,EYE-.430),(.105,.05,.012),'ash',rz+.35);rod(at(1.66,-.24,EYE-.467),at(1.56,-.09,EYE-.467),.0045,.0045,'lead',8)
    me=b.done('terrace');me.polygons.foreach_set('use_smooth',np.zeros(len(me.polygons),bool));me.update();put(me)
if A['seat']: terrace()

# ---------- 光 ----------
sc=bpy.context.scene;sun=bpy.data.lights.new('sun','SUN');so=bpy.data.objects.new('sun',sun);sc.collection.objects.link(so)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');ramp=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs['Z'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],bg.inputs['Color']);ramp.color_ramp.elements[0].position=.0;ramp.color_ramp.elements[1].position=.55
# 太阳方位（度，右为正，正前方 0）、高度、颜色、强度、角半径、天边、天顶、天光强度
HOUR=dict(morning=(-98,18,0xffd8a4,4.9,1.5,0xf3dfc2,0x9fbbd0,.85),day=(121,27,0xffe8c4,4.9,1.2,0xe9e6da,0x8fb2cd,.95),dusk=(66,5.2,0xffb072,3.6,1.2,0xf3c79c,0x9a9fc0,.80),night=(-30,34,0xb4c8f0,.42,1.5,0x4a5680,0x1c2748,.32),blue=(64,2.4,0xff9a78,.55,2.5,0xe9a683,0x53648f,.46))
def set_hour(h):
    az,el,col,st,ang,lo,hi,bs=HOUR[h];d=Vector((math.sin(az*D)*math.cos(el*D),math.cos(az*D)*math.cos(el*D),math.sin(el*D)));so.rotation_euler=d.to_track_quat('Z','Y').to_euler();sun.color=hexc(col);sun.energy=st;sun.angle=ang*D;ramp.color_ramp.elements[0].color=(*hexc(lo),1);ramp.color_ramp.elements[1].color=(*hexc(hi),1);bg.inputs['Strength'].default_value=bs
    for inp,v in GLOW: inp.default_value=v[h]

if A['only']=='train': # 单出火车：别的都藏起来，页面里要能拖着它走
    for o in bpy.data.objects:
        if o.type=='MESH' and o not in TR: o.hide_render=True
# ---------- 拍 ----------
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(0,0,EYE);co.rotation_euler=(math.pi/2,0,0);cam.type='PANO';cam.panorama_type='CENTRAL_CYLINDRICAL'
cam.central_cylindrical_range_u_min,cam.central_cylindrical_range_u_max=A['u'];cam.central_cylindrical_range_v_min,cam.central_cylindrical_range_v_max=A['v'];cam.central_cylindrical_radius=1;cam.clip_end=1e5
r=sc.render;r.engine='CYCLES';r.resolution_y=A['h'];r.resolution_x=int(round(A['h']*(A['u'][1]-A['u'][0])/(A['v'][1]-A['v'][0])));r.resolution_percentage=100;r.film_transparent=True
pf=bpy.context.preferences.addons['cycles'].preferences;pf.compute_device_type='METAL';pf.get_devices()
for d in pf.devices: d.use=d.type=='METAL'
cy=sc.cycles;cy.device='GPU';cy.samples=A['spp'];cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=4;cy.use_adaptive_sampling=True;cy.sample_clamp_indirect=4;cy.tile_size=1024
vl=sc.view_layers[0];vl.use_pass_z=True;vl.use_pass_normal=True;vl.use_pass_material_index=True
im=r.image_settings
try: im.media_type='MULTI_LAYER_IMAGE'
except Exception as e: print(e)
im.file_format='OPEN_EXR_MULTILAYER';im.color_depth='32'
import OpenImageIO as oiio
os.makedirs(A['out'],exist_ok=True)
for h in A['hours']:
    set_hour(h);t0=time.time();f=os.path.join(A['out'],h+'.exr');r.filepath=f;bpy.ops.render.render(write_still=True);i=oiio.ImageInput.open(f);P_={};n=0
    while i.seek_subimage(n,0): sp_=i.spec();P_[sp_.getattribute('name').split('.')[-1]]=i.read_image(n,0,0,sp_.nchannels,'float').reshape(sp_.height,sp_.width,-1);n+=1
    i.close();os.remove(f)
    if h==A['hours'][0]:
        np.concatenate([P_['Normal'],np.minimum(P_['Depth'],6e4)],-1).astype(np.float32).tofile(os.path.join(A['out'],'aux.f32'));P_['Material Index'].round().astype(np.uint8).tofile(os.path.join(A['out'],'kind.u8'))
    P_['Combined'].astype(np.float16).tofile(os.path.join(A['out'],h+'.f16'));log('RENDERED',h,P_['Combined'].shape,round(time.time()-t0,1),'s')
json.dump(dict(w=r.resolution_x,h=r.resolution_y,u=A['u'],v=A['v'],hours=A['hours']),open(os.path.join(A['out'],'meta.json'),'w'))
