# 窗边的一张桌子。全部由这份脚本建出来，没有外来模型和贴图。
# blender -b --factory-startup --python table.py -- '{"out":"dir","view":"hero","w":1300,"spp":64}'
# 单位是米。桌面高 0.75，窗在桌子后面，早上的光从左后方的窗外进来。
import bpy, sys, json, math, os, time
import numpy as np
from mathutils import Vector, Matrix
T0=time.time(); log=lambda *a: print('[%5.1fs]'%(time.time()-T0),*a,flush=True)
A=dict(out='/tmp/table',view='hero',w=1300,spp=64,hour='morning',bench=False,card='',lamp=0)
A.update(json.loads(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else {})
rng=np.random.default_rng(11); TOP=.75; PI=math.pi
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc=bpy.context.scene

def hexc(h):
    c=np.array([(h>>16&255),(h>>8&255),h&255])/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# ---------- 材质 ---------- 笔法编号：1 墙和布 2 草地 3 叶和花 4 器物 5 桌面 6 纸
M={}
def mat(name,kind,color=None,rough=.7,vcol=False,noise=0.,nscale=20.,spec=.3,trans=0.,emit=0.,stretch=None,glass=False):
    m=bpy.data.materials.new(name); m.pass_index=kind; m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec
    src=None
    if vcol: a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='Col'; src=a.outputs['Color']
    if color is not None: c=nt.nodes.new('ShaderNodeRGB'); c.outputs[0].default_value=(*hexc(color),1); src=c.outputs[0]
    if noise:
        g=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch or (1,1,1); nt.links.new(g.outputs['Object'],mp.inputs['Vector'])
        t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=nscale; t.inputs['Detail'].default_value=5; nt.links.new(mp.outputs[0],t.inputs['Vector'])
        r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=1-noise; r.inputs['To Max'].default_value=1+noise; nt.links.new(t.outputs['Fac'],r.inputs['Value'])
        x=nt.nodes.new('ShaderNodeVectorMath'); x.operation='SCALE'; nt.links.new(src,x.inputs[0]); nt.links.new(r.outputs['Result'],x.inputs['Scale']); src=x.outputs[0]
    nt.links.new(src,b.inputs['Base Color'])
    if trans:
        tr=nt.nodes.new('ShaderNodeBsdfTranslucent'); mx=nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=trans; nt.links.new(src,tr.inputs['Color']); nt.links.new(b.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes['Material Output'].inputs['Surface'])
    if emit: nt.links.new(src,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    M[name]=m; return m
mat('wall',1,0xe6dac5,noise=.05,nscale=3); mat('frame',4,0xefe7d8,noise=.04,nscale=6,rough=.5); mat('sill',4,0xe9dfcc,noise=.05,nscale=6)
mat('curtain',1,0xefe6d4,trans=.55,noise=.04,nscale=8)
mat('table',5,0xb48c68,noise=.22,nscale=5,stretch=(.55,7,1),rough=.42,spec=.45); mat('tabled',5,0x8a6a50,noise=.2,nscale=6)
mat('cloth',5,vcol=True,rough=.95,spec=.1)
mat('china',4,0xf4efe6,rough=.18,spec=.6); mat('blue',4,0x44628c,rough=.25,spec=.5); mat('tea',4,0x9a5426,rough=.08,spec=.6); mat('jug',4,0xd9dfe0,rough=.25,spec=.55,noise=.05,nscale=12)
mat('leaf',3,vcol=True,trans=.35,rough=.6); mat('petal',3,vcol=True,trans=.42,rough=.75); mat('core',3,vcol=True,rough=.9); mat('stem',3,0x6d8450,trans=.2)
mat('paper',6,0xf6f0e3,rough=.9,trans=.08); mat('kraft',6,0xcfae82,rough=.9,noise=.06,nscale=30); mat('ink',6,0x4c5166,rough=.9); mat('inkr',6,0xa8583c,rough=.9); mat('rule',6,0xb9c3c8,rough=.9); mat('photo',6,vcol=True,rough=.5)
mat('leafp',4,0x8ba06a,noise=.1,nscale=30); mat('terra',4,0xb9694a,noise=.12,nscale=18,rough=.85); mat('soil',3,0x4a382d,noise=.3,nscale=60); mat('tin',4,0x7f9a95,rough=.4,spec=.5,noise=.06,nscale=9); mat('brass',4,0xb98f4a,rough=.35,spec=.6)
mat('b1',4,0x9c5a44,noise=.05); mat('b2',4,0x4f6d70,noise=.05); mat('b3',4,0xd9b878,noise=.05); mat('b4',4,0x6d6485,noise=.05); mat('page',6,0xece2cc,noise=.08,nscale=5,stretch=(1,1,60))
mat('body',4,0xd7cdb9,rough=.45,noise=.03); mat('dark',4,0x4a4541,rough=.5); mat('grille',4,0x8b8378,rough=.6); mat('steel',4,0xb9b6ae,rough=.3,spec=.7); mat('lemon',4,0xe6bd4a,noise=.06,nscale=40,rough=.5); mat('pencil',4,0xd48c3c,rough=.5); mat('wood',4,0xc9a274,noise=.12,nscale=20)
mat('grass',2,vcol=True,rough=.95); mat('bush',3,vcol=True,trans=.3,rough=.8); mat('path',2,0xd9c8a6,noise=.12,nscale=3); mat('hill',2,vcol=True,rough=1.); mat('bark',3,0x6d5948,noise=.2,nscale=8); mat('fence',4,0xddd2bd,noise=.06,nscale=4)

def mesh(name,v,f,mats,mi=None,col=None,smooth=True):
    me=bpy.data.meshes.new(name); v=np.asarray(v,np.float32); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel())
    if isinstance(f,np.ndarray): f=f.astype(np.int32); k=f.shape[1]; fl=f.ravel(); ls=np.arange(0,f.size,k,dtype=np.int32); n=len(f)
    else: ls=np.cumsum([0]+[len(q) for q in f[:-1]]).astype(np.int32); fl=np.array([i for q in f for i in q],np.int32); n=len(f)
    me.loops.add(len(fl)); me.loops.foreach_set('vertex_index',fl); me.polygons.add(n); me.polygons.foreach_set('loop_start',ls)
    for m in (mats if isinstance(mats,(list,tuple)) else [mats]): me.materials.append(M[m])
    if mi is not None: me.polygons.foreach_set('material_index',np.asarray(mi,np.int32))
    me.polygons.foreach_set('use_smooth',np.full(n,bool(smooth)))
    me.update(); me.validate()
    if col is not None:
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([col,np.ones((len(col),1))],1).astype(np.float32).ravel())
    return me
ID=[0]
def put(me,loc=(0,0,0),rot=(0,0,0),sc_=1.):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=rot if hasattr(rot,'__len__') else (0,0,rot); o.scale=(sc_,)*3 if np.isscalar(sc_) else sc_; o.pass_index=ID[0]; sc.collection.objects.link(o); return o
def box(c,d,m,rot=(0,0,0),bev=.0):
    x,y,z=[q/2 for q in d]; v=[(a*x,b*y,e*z) for e in(-1,1) for b in(-1,1) for a in(-1,1)]
    o=put(mesh('box',v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m,smooth=False),c,rot)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    return o
def lathe(prof,m,loc,n=56,mi=None,rot=(0,0,0),sc_=1.):
    p=np.array(prof,float); a=np.linspace(0,2*PI,n,endpoint=False); k=len(p)
    v=np.stack([np.outer(p[:,0],np.cos(a)),np.outer(p[:,0],np.sin(a)),np.repeat(p[:,1:2],n,1)],-1).reshape(-1,3)
    i=np.arange(k-1)[:,None]*n+np.arange(n)[None]; j=np.arange(k-1)[:,None]*n+(np.arange(n)[None]+1)%n
    f=np.stack([i,j,j+n,i+n],-1).reshape(-1,4); return put(mesh('lathe',v,f,m,None if mi is None else np.repeat(mi,n)),loc,rot,sc_)
def smooth(p,n):
    p=np.array(p,float); k=np.linspace(0,len(p)-1,n); i=np.clip(k.astype(int),0,len(p)-2); f=(k-i)[:,None]; Q=lambda j:p[np.clip(j,0,len(p)-1)]; a,b,c,d=Q(i-1),Q(i),Q(i+1),Q(i+2)
    return .5*(2*b+(-a+c)*f+(2*a-5*b+4*c-d)*f**2+(-a+3*b-3*c+d)*f**3)
def tube(pts,r,m,n=8,rend=None,loc=(0,0,0)):
    p=np.array(pts,float); p=smooth(p,24) if 4<=len(p)<=7 else p; k=len(p); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; up=np.array([0.,.3,1.]); s=np.cross(t,up); s/=np.linalg.norm(s,axis=1)[:,None]+1e-9; u=np.cross(s,t)
    R=np.linspace(r,rend if rend is not None else r,k)[:,None,None]; a=np.linspace(0,2*PI,n,endpoint=False)
    v=(p[:,None]+R*(s[:,None]*np.cos(a)[None,:,None]+u[:,None]*np.sin(a)[None,:,None])).reshape(-1,3)
    i=np.arange(k-1)[:,None]*n+np.arange(n)[None]; j=np.arange(k-1)[:,None]*n+(np.arange(n)[None]+1)%n
    return put(mesh('tube',v,np.stack([i,j,j+n,i+n],-1).reshape(-1,4),m),loc)
bez=lambda a,b,c,n=14: [tuple((1-t)**2*np.array(a)+2*t*(1-t)*np.array(b)+t*t*np.array(c)) for t in np.linspace(0,1,n)]

# ---------- 花 ----------
def petal(L,W,cup,curl,nu=8,nv=7): # 一片花瓣：根在原点，朝 +x 长
    u=np.linspace(0,1,nu); v=np.linspace(-1,1,nv); U,V=np.meshgrid(u,v,indexing='ij'); w=W*np.clip(U+.03,0,1)**.55*np.sqrt(np.clip(1.02-U**5,0,1))*(1-.10*np.exp(-((V)/.25)**2)*0)
    x=U*L*(1-.10*V*V*U); y=V*w*.5; z=cup*L*(V*V*.55)*np.sin(U*PI*.8+.2)+curl*L*U*U
    i=np.arange(nu-1)[:,None]*nv+np.arange(nv-1)[None]; return np.stack([x,y,z],-1).reshape(-1,3),np.stack([i,i+1,i+nv+1,i+nv],-1).reshape(-1,4),U.ravel()
def rot3(ax,a): return np.array(Matrix.Rotation(a,3,ax))
def flower(kind,c_out,c_in,R,seed):
    r=np.random.default_rng(seed); vs=[];fs=[];cs=[];n=0; co,ci=hexc(c_out),hexc(c_in)
    def add(P,F,C):
        nonlocal n; vs.append(P);fs.append(F+n);cs.append(C);n+=len(P)
    if kind=='peony': N=38; spec=[(i,.42+.55*(i/N)**.8,.50+.62*(i/N),1.42-1.30*(i/N)**1.1,.75,.30-.34*(i/N)) for i in range(N)]
    if kind=='daisy': N=19; spec=[(i,1.,.30,.10+.10*r.random(),.12,-.10-.10*r.random()) for i in range(N)]
    if kind=='poppy': N=6; spec=[(i,1.,1.30,.55-.25*(i%2),.42,.10) for i in range(N)]
    if kind=='corn': N=16; spec=[(i,.95,.34,.55-.3*r.random(),.25,.12) for i in range(N)]
    for i,L,W,ang,cup,curl in spec:
        P,F,U=petal(R*L*(1+.10*r.normal()),R*W,cup,curl); az=(i*2.399963 if kind in('peony','corn') else i/N*2*PI)+r.normal()*.07; P=P@rot3('Y',-ang-r.normal()*.05).T@rot3('Z',az).T; P[:,2]+=.02*R*(i%3)
        k=np.clip(U*.9+r.normal()*.10+(0 if kind!='peony' else .15*(i/N)),0,1)[:,None]; add(P,F,(ci*(1-k)+co*k)*(1+r.normal()*.07))
    m=np.zeros(sum(len(f) for f in fs),int)
    if kind in('daisy','poppy'):
        g=14; a=np.linspace(0,2*PI,g,endpoint=False); h=np.linspace(0,PI/2,5); rr=R*(.27 if kind=='daisy' else .16)
        P=np.array([(rr*math.cos(t)*math.cos(b),rr*math.cos(t)*math.sin(b),rr*.7*math.sin(t)+.03*R) for t in h for b in a]); i=np.arange(4)[:,None]*g+np.arange(g)[None]; j=np.arange(4)[:,None]*g+(np.arange(g)[None]+1)%g
        F=np.stack([i,j,j+g,i+g],-1).reshape(-1,4); C=np.tile(hexc(0xe0a32c if kind=='daisy' else 0x4a3a30),(len(P),1))*(1+r.normal(size=(len(P),1))*.12); add(P,F,C); m=np.concatenate([m,np.ones(len(F),int)])
    return mesh(kind,np.concatenate(vs),np.concatenate(fs),['petal','core'],m,np.clip(np.concatenate(cs),0,1))
def leafblade(L,W,col,seed,droop=.35):
    r=np.random.default_rng(seed); P,F,U=petal(L,W,.35,-droop,9,5); P[:,1]*=np.clip(1.15-U**2.2,.05,1); return mesh('leaf',P,F,'leaf',None,np.clip(np.tile(hexc(col),(len(P),1))*(.85+.3*U[:,None]+r.normal()*.05),0,1))
def aim(d): return Vector(d).to_track_quat('Z','Y').to_euler()
def bloom(me,base,tip,face,s=1.,stem=.0022,bend=(0,0,0)):
    mid=(np.array(base)+np.array(tip))/2+np.array(bend); tube(bez(base,mid,tip),stem,'stem',6); put(me,tip,aim(face),s)
FL=dict(p1=flower('peony',0xf0b49a,0xd9785c,.052,1),p2=flower('peony',0xf6dccb,0xe6a78c,.050,2),p3=flower('peony',0xde8a68,0xb9553c,.046,3),d1=flower('daisy',0xfbf6ea,0xe9e2cd,.036,4),d2=flower('daisy',0xfaf3e4,0xe5dcc4,.032,5),c1=flower('corn',0x6f88bd,0x46588f,.024,6),c2=flower('corn',0x8d9ccb,0x55649c,.022,7),y1=flower('poppy',0xe9b25a,0xd98d3c,.036,8),y2=flower('poppy',0xe8825a,0xc45a3a,.040,9))
LV=[leafblade(.10,.036,0x6f8a4e,1),leafblade(.085,.030,0x879c5c,2),leafblade(.12,.030,0x55734a,3,.55),leafblade(.07,.034,0x93a56b,4,.2)]

# ---------- 屋子 ----------
ID[0]=20; box((0,-.10,TOP-.02),(3.6,1.16,.04),'table',bev=.006)
for y in(-.66,): box((0,y+.01,TOP-.085),(3.4,.03,.09),'tabled')
ID[0]=20
nu,nv=120,60; u=np.linspace(0,1,nu); w=np.linspace(0,1,nv); U,W=np.meshgrid(u,w,indexing='ij'); X=-.92+1.30*U; Y=-.60+.50*W+.05*U; Z=.0016+.0022*(np.sin(U*31+W*5)*np.sin(W*9+U*4)+1)+.004*np.exp(-((W-.5-.2*np.sin(U*3))/.05)**2)
i=np.arange(nu-1)[:,None]*nv+np.arange(nv-1)[None]; C=np.tile(hexc(0xdcd8cc),(nu*nv,1)).reshape(nu,nv,3); st=((np.abs(W-.07)<.012)|(np.abs(W-.115)<.02)|(np.abs(W-.16)<.012)|(np.abs(W-.93)<.012)|(np.abs(W-.885)<.02)|(np.abs(W-.84)<.012)); C[st]=hexc(0x8a9db6)
put(mesh('cloth',np.stack([X,Y,TOP+Z],-1).reshape(-1,3),np.stack([i,i+nv,i+nv+1,i+1],-1).reshape(-1,4),'cloth',None,C.reshape(-1,3)))
ID[0]=21; WX0,WX1,WZ0,WZ1=-1.28,.86,.88,2.35; WY=.62
box((-2.6,WY+.06,1.5),(2.64,.12,3.2),'wall'); box((2.3,WY+.06,1.5),(2.88,.12,3.2),'wall'); box((-.2,WY+.06,WZ0/2),(2.3,.12,WZ0),'wall')
ID[0]=22; box(((WX0+WX1)/2,WY-.02,WZ0-.012),(WX1-WX0+.16,.24,.03),'sill',bev=.005)
for x in(WX0+.03,WX1-.03,(WX0+WX1)/2+.02): box((x,WY+.04,1.6),(.055 if abs(x)>.5 else .065,.07,1.5),'frame',bev=.004)
box(((WX0+WX1)/2,WY+.04,WZ0+.03),(WX1-WX0,.07,.055),'frame',bev=.004)
for x0,x1 in((WX0+.06,-.23),(-.13,WX1-.06)): box(((x0+x1)/2,WY+.045,1.375),(x1-x0,.028,.026),'frame'); box(((x0+x1)/2,WY+.045,1.375),(.024,.028,1.),'frame')
ID[0]=23
def curtain(x0,x1,y,z0,z1,folds,seed,gather=.0):
    nu,nv=150,40; u=np.linspace(0,1,nu); w=np.linspace(0,1,nv); U,W=np.meshgrid(u,w,indexing='ij'); s=.030*(.6+.5*W); ph=seed
    x=x0+(x1-x0)*(U*(1-gather*W*W)); yy=y+s*np.sin(U*folds*2*PI+ph+.8*np.sin(W*2+ph))+.012*np.sin(U*folds*4.7*PI+W*3); z=z1+(z0-z1)*W+.01*np.sin(U*40)*W
    i=np.arange(nu-1)[:,None]*nv+np.arange(nv-1)[None]; put(mesh('curtain',np.stack([x,yy,z],-1).reshape(-1,3),np.stack([i,i+1,i+nv+1,i+nv],-1).reshape(-1,4),'curtain'))
curtain(-1.62,-1.02,.50,.80,2.6,7,1.); curtain(.80,1.36,.50,.80,2.6,7,3.)

# ---------- 桌上 ----------
def P(x,y,z=0.): return (x,y,TOP+z+(.0052 if -.92<x<.38 and -.60<y<-.08 else 0.))
# 1 花和水罐
ID[0]=1; vx,vy=-.50,.12
lathe([(0,.004),(.050,.004),(.058,.012),(.074,.05),(.080,.085),(.072,.125),(.052,.155),(.046,.172),(.052,.190),(.058,.198),(.054,.198),(.047,.188),(.041,.172),(.047,.15),(.06,.12)],'jug',P(vx,vy),mi=None)
for z,rr in((.052,.0755),(.060,.0775),(.150,.0560)): lathe([(rr,z-.003),(rr+.0012,z),(rr,z+.003)],'blue',P(vx,vy))
tube([(vx+.050+.0,vy,TOP+.17),(vx+.095,vy,TOP+.178),(vx+.112,vy,TOP+.135),(vx+.10,vy,TOP+.09),(vx+.075,vy,TOP+.068)],.0075,'jug',10)
neck=np.array(P(vx,vy,.185))
def spray(name,dx,dy,dz,s=1.,f=None,bend=0.):
    tip=neck+np.array([dx,dy,dz]); d=np.array([dx*1.2,dy-.16,dz*.62+.02]) if f is None else np.array(f); bloom(FL[name],tuple(neck+np.array([dx*.10,dy*.1,-.05])),tuple(tip),d/np.linalg.norm(d),s,bend=(dx*-.12,0,bend+.02))
for a in [('p1',-.075,-.075,.075,1.22),('p2',.045,-.085,.100,1.18),('p3',-.010,-.05,.175,1.12),('p1',.125,-.03,.150,1.02),('p2',-.140,-.01,.150,1.06),('p3',.095,-.09,.035,.92),('y1',-.185,-.03,.215,1.),('y2',.020,.02,.285,1.05),('y1',.170,.01,.250,.95),('d1',-.080,-.02,.260,1.05),('d2',.090,-.02,.225,1.05),('d1',.200,-.05,.110,1.),('d2',-.170,-.07,.050,1.1),('d1',.045,.0,.345,.92),('d2',-.215,.02,.130,.95),('c1',-.115,-.05,.215,1.1),('c2',.150,-.05,.195,1.15),('c1',-.025,-.07,.250,1.05),('c2',-.040,.02,.355,1.),('c1',.235,.0,.195,1.),('c2',-.250,.0,.235,1.),('c1',.10,.03,.33,1.)]: spray(*a)
for i in range(30):
    a=rng.uniform(0,2*PI); e=rng.uniform(.0,.9); r=rng.uniform(.03,.13); p=neck+np.array([math.cos(a)*r,math.sin(a)*r*.7,.01+e*.15]); put(LV[i%4],tuple(p),(rng.normal()*.4,-e*.9+.2,a),rng.uniform(.8,1.35))
for dx,dz,s in((-.27,.10,1),(.27,.05,-1),(-.10,.40,1),(.18,.36,-1)): # 细枝
    q=bez(tuple(neck),tuple(neck+np.array([dx*.3,0,dz*.8+.05])),tuple(neck+np.array([dx,-.02,dz])),10); tube(q,.0018,'stem',5,.0008)
    for k in range(3,10):
        for sg in(-1,1): put(LV[3],q[k],(rng.normal()*.3,-.3+rng.normal()*.2,(0 if dx>0 else PI)+sg*1.0),.42)
for x,y,n,s in((-.36,-.10,'p1',.0),(-.60,-.06,'d1',1.)): # 落在桌上的花瓣
    pass
for i in range(6): put(mesh('fall',*petal(.026,.024,.4,.2)[:2],'petal',None,np.tile(hexc(0xf0b89c),(56,1))),P(vx+.09+rng.normal()*.09,vy-.13+rng.normal()*.05,.003),(0,0,rng.uniform(0,6)))
# 2 茶杯
ID[0]=2; cx,cy=-.155,-.165
lathe([(0,.004),(.040,.004),(.052,.008),(.074,.016),(.079,.020),(.076,.0205),(.050,.012),(0,.010)],'china',P(cx,cy)); lathe([(.0745,.0185),(.0775,.0212),(.0785,.0205)],'blue',P(cx,cy))
lathe([(0,.012),(.024,.012),(.026,.018),(.034,.030),(.043,.050),(.0465,.072),(.0475,.078),(.0455,.078),(.044,.070),(.041,.052),(.0,.052)],'china',P(cx,cy)); lathe([(0,.0665),(.0425,.0665)],'tea',P(cx,cy)); lathe([(.0463,.069),(.0478,.0725),(.0478,.0765)],'blue',P(cx,cy))
tube([(cx+.044,cy-.004,TOP+.066),(cx+.066,cy-.008,TOP+.070),(cx+.076,cy-.010,TOP+.052),(cx+.064,cy-.008,TOP+.034),(cx+.040,cy-.004,TOP+.030)],.0042,'china',10)
tube([(cx-.075,cy-.035,TOP+.022),(cx-.02,cy-.058,TOP+.021),(cx+.03,cy-.066,TOP+.021)],.0028,'steel',6)
# 3 书
ID[0]=3; bx,by=-.98,.10; z=0.
for i,(w,d,h,m,r) in enumerate([(.30,.21,.040,'b2',.10),(.27,.195,.032,'b1',-.05),(.255,.18,.026,'b3',.16),(.22,.16,.034,'b4',-.12)]):
    q=(bx+rng.normal()*.008,by+rng.normal()*.006); ro=(0,0,r); R_=np.array(Matrix.Rotation(r,3,'Z')); at=lambda a,b,c:tuple(np.array([q[0],q[1],TOP+z+h/2])+R_@np.array([a,b,c]))
    box(at(0,.004,0),(w-.008,d-.010,h-.007),'page',ro); box(at(0,0,h/2-.0015),(w,d,.003),m,ro); box(at(0,0,-h/2+.0015),(w,d,.003),m,ro); box(at(0,-d/2,0),(w,.004,h),m,ro,bev=.0015)
    for e in(-.34,.34): box(at(e*w,-d/2-.0022,0),(.006,.0015,h*.92),'brass',ro)
    box(at(0,-d/2-.0022,0),(w*.34,.0015,h*.34),'page',ro); z+=h
lathe([(0,0),(.026,.002),(.033,.018),(.030,.034),(.012,.046),(0,.05)],'lemon',(bx+.03,by-.01,TOP+z+.028),rot=(0,PI/2-.3,.4))
# 4 信和信封
def sheet(cx,cy,w,h,rz,m,curl=.012,z0=.002,n=16,mcol=None):
    u=np.linspace(-.5,.5,n); U,V=np.meshgrid(u,u,indexing='ij'); Z=curl*(np.clip(np.abs(U*2)-.55,0,1)**2*2.2+np.clip(V*2-.5,0,1)**2*2.)+.0006*np.sin(V*9)
    i=np.arange(n-1)[:,None]*n+np.arange(n-1)[None]; f=np.stack([i,i+n,i+n+1,i+1],-1).reshape(-1,4); put(mesh('sheet',np.stack([U*w,V*h,Z],-1).reshape(-1,3),f,m,None,mcol),P(cx,cy,z0),rz)
def lines(cx,cy,w,h,rz,rows,m='ink',th=.0028,z=.0045,left=-.40,words=True,seed=1):
    r=np.random.default_rng(seed); v=[];f=[]; c,s=math.cos(rz),math.sin(rz)
    for y,L in rows:
        x=left*w
        while x<left*w+L*w:
            k=r.uniform(.012,.034) if words else L*w; k=min(k,left*w+L*w-x)
            if k<.004: break
            n=len(v); v+=[(x,y*h-th/2,0),(x+k,y*h-th/2+r.normal()*.0004,0),(x+k,y*h+th/2,0),(x,y*h+th/2,0)]; f.append((n,n+1,n+2,n+3)); x+=k+.006
    put(mesh('ink',v,f,m,smooth=False),P(cx,cy,z),rz)
ID[0]=4; lx,ly,lr=-.46,-.33,.13
sheet(lx-.075,ly+.055,.235,.125,lr+.42,'kraft',.004,.0015); box(P(lx-.155,ly+.050,.0035),(.024,.028,.0008),'inkr',(0,0,lr+.42))
sheet(lx,ly,.205,.255,lr,'paper',.010,.0045); lines(lx,ly,.205,.255,lr,[(.36,.30),(.24,.80),(.17,.76),(.10,.82),(.03,.52),(-.08,.80),(-.15,.72),(-.22,.36),(-.34,.26)],z=.0095)
# 5 明信片（给了 card 就印上画好的花园）
ID[0]=5; px,py,pr=.075,-.30,-.24
sheet(px,py,.150,.115,pr,'paper',.003,.002)
n=40; u=np.linspace(-.5,.5,n); U,V=np.meshgrid(u,u,indexing='ij'); hz=.05+.10*np.sin(U*5+1)*.4; C=np.where((V>hz)[...,None],hexc(0xbfd0d6)*(1-.25*V[...,None])+.05,hexc(0x7f9468)*(1+.5*(V[...,None]+.3))); fl=lambda a,b,R,c0,c1,k,C:(lambda th,d:np.where((d<R*(.74+.26*np.cos(k*th))) [...,None],np.where((d<R*.26)[...,None],hexc(c1),hexc(c0)*(1.12-.35*(d/R))[...,None]),C))(np.arctan2(V-b,(U-a)*1.36),np.hypot((U-a)*1.36,V-b)); C=fl(-.26,-.12,.20,0xf6ead6,0xe0a83c,7,C); C=fl(.13,.02,.36,0xdd7f5a,0x5a3b32,5,C); C=fl(.40,-.24,.15,0x8d95cc,0xf0dcae,6,C)
if A['card']:
    n=132; u=np.linspace(-.5,.5,n); U,V=np.meshgrid(u,u,indexing='ij'); im_=np.fromfile(A['card'],np.uint8).reshape(132,220,3)/255.; C=im_[np.clip(((.5-V)*131).round().astype(int),0,131),np.clip(((U+.5)*219).round().astype(int),0,219)]; C=np.where(C<=.04045,C/12.92,((C+.055)/1.055)**2.4)*1.12
i=np.arange(n-1)[:,None]*n+np.arange(n-1)[None]; put(mesh('photo',np.stack([U*.132,V*.097,U*0],-1).reshape(-1,3),np.stack([i,i+n,i+n+1,i+1],-1).reshape(-1,4),'photo',None,np.clip(C,0,1).reshape(-1,3)),P(px,py,.0058),pr)
# 6 账本和铅笔
ID[0]=6; nx,ny,nr=.40,-.27,.10
for sg in(-1,1):
    c,s=math.cos(nr),math.sin(nr); ox=sg*.086; q=(nx+ox*c,ny+ox*s); box(P(q[0],q[1],.006),(.170,.235,.012),'page',(0,0,nr)); sheet(q[0],q[1],.168,.232,nr,'paper',.003,.0125)
    lines(q[0],q[1],.168,.232,nr,[(y,.86) for y in np.linspace(.38,-.40,10)],'rule',.0011,.0165,-.43,False)
    lines(q[0],q[1],.168,.232,nr,[(y-.035,.30) for y in np.linspace(.38,-.28,7 if sg<0 else 5)],'ink',.0045,.0172,-.40,True,5+sg)
    lines(q[0],q[1],.168,.232,nr,[(y-.035,.13) for y in np.linspace(.38,-.28,7 if sg<0 else 5)],'inkr' if sg>0 else 'ink',.0045,.0172,.22,True,9+sg)
tube([(nx+.05,ny-.115,TOP+.021),(nx+.20,ny-.035,TOP+.021)],.0036,'pencil',6); tube([(nx+.05,ny-.115,TOP+.021),(nx+.036,ny-.1225,TOP+.021)],.0036,'wood',6,.0004)
# 7 录音机
ID[0]=7; rx,ry,rr_=.355,.085,-.16; RR=np.array(Matrix.Rotation(rr_,3,'Z')); at=lambda a,b,c:tuple(np.array(P(rx,ry))+RR@np.array([a,b,c]))
box(at(0,0,.083),(.250,.075,.155),'body',(0,0,rr_),bev=.010); box(at(-.055,-.0385,.090),(.105,.003,.105),'grille',(0,0,rr_))
for i in range(7): box(at(-.055,-.0405,.048+i*.014),(.096,.002,.004),'dark',(0,0,rr_))
box(at(.062,-.0385,.098),(.098,.003,.062),'dark',(0,0,rr_),bev=.002)
for e in(.040,.084): lathe([(0,0),(.015,0),(.015,.004),(0,.004)],'body',at(e,-.0400,.098),rot=(PI/2,0,rr_),n=24)
for i in range(5): box(at(.022+i*.020,-.040,.050),(.015,.008,.014),'inkr' if i==0 else 'steel',(0,0,rr_),bev=.002)
tube([at(-.105,0,.158),at(-.10,0,.196),at(0,0,.205),at(.10,0,.196),at(.105,0,.158)],.0055,'steel',8); tube([at(.095,.02,.16),at(.150,.03,.36)],.0016,'steel',6)
# 8 花苗
ID[0]=8
def pot(x,y,s,kind,seed):
    r=np.random.default_rng(seed); lathe([(0,.002),(.033,.002),(.043,.066),(.049,.066),(.050,.084),(.044,.084),(.042,.070),(0,.070)],'terra',P(x,y),sc_=s); lathe([(0,.0715),(.0425,.0715)],'soil',P(x,y),sc_=s,n=24)
    top=np.array(P(x,y,.072*s))
    for i in range({'tomato':9,'basil':12,'berry':10}[kind]):
        a=i*2.4+r.normal()*.3; h=r.uniform(.05,.15) if kind!='berry' else r.uniform(.03,.08); R=r.uniform(.02,.07); tip=top+np.array([math.cos(a)*R,math.sin(a)*R,h])*s; tube(bez(tuple(top),tuple(top+np.array([0,0,h*.8])*s),tuple(tip),8),.0016*s,'stem',5)
        for k in range(3): put(LV[(i+k)%2+(1 if kind=='basil' else 0)],tuple(tip-np.array([0,0,.012*k])),(r.normal()*.3,-.25+r.normal()*.25,a+(k-1)*1.1),s*r.uniform(.42,.72))
        if kind=='berry' and i%3==0: lathe([(0,0),(.009,.004),(.010,.012),(.004,.020),(0,.021)],'inkr',tuple(tip+np.array([0,-.01,-.012])),n=14)
pot(.66,.02,1.15,'tomato',1); pot(.79,-.09,1.0,'basil',2); pot(.90,.05,1.2,'berry',3); pot(1.05,-.10,1.05,'tomato',4)
# 9 剪刀和麻绳
ID[0]=9; sx,sy,sr=.70,-.33,.55; S_=np.array(Matrix.Rotation(sr,3,'Z')); sq=lambda a,b:tuple(np.array(P(sx,sy,.005))+S_@np.array([a,b,0]))
for sg in(-1,1): put(mesh('blade',[(0,-.006*sg,0),(.115,.010*sg,0),(.11,.017*sg,.0),(0,.008*sg,0),(0,-.006*sg,.003),(.115,.010*sg,.002),(.11,.017*sg,.002),(0,.008*sg,.003)],[(4,5,6,7),(0,3,2,1),(0,1,5,4),(2,3,7,6)],'steel',smooth=False),P(sx,sy,.004),(0,0,sr)); a=np.linspace(0,2*PI,20); tube([sq(-.055+.026*math.cos(t),sg*.020+.017*math.sin(t)) for t in a],.0042,'dark',8); tube([sq(0,0),sq(-.03,sg*.012)],.004,'dark',6)
# 10 洒水壶
ID[0]=10; wx,wy=1.02,.26
lathe([(0,.002),(.078,.002),(.080,.010),(.074,.15),(.076,.156),(.055,.170),(.0,.172)],'tin',P(wx,wy)); tube([(wx-.07,wy-.02,TOP+.05),(wx-.15,wy-.05,TOP+.12),(wx-.205,wy-.075,TOP+.20)],.013,'tin',12,.008); lathe([(0,0),(.028,.018),(.030,.024),(0,.028)],'brass',(wx-.205,wy-.075,TOP+.198),rot=(0,-.75,.3)); a=np.linspace(-.3,PI-.2,14); tube([(wx+.075*math.cos(t),wy,TOP+.16+.095*math.sin(t)) for t in a],.006,'tin',8)
# 11 眼镜
ID[0]=11; gx,gy=-.72,-.24
for sg in(-1,1): a=np.linspace(0,2*PI,26); tube([(gx+sg*.031+.024*math.cos(t),gy+.004*math.cos(t),TOP+.022+.020*math.sin(t)) for t in a],.0016,'brass',6); tube([(gx+sg*.055,gy,TOP+.028),(gx+sg*.052,gy+.10,TOP+.012)],.0014,'brass',6)
tube([(gx-.008,gy,TOP+.026),(gx,gy,TOP+.030),(gx+.008,gy,TOP+.026)],.0015,'brass',6)
if A['lamp']: # 13 台灯。lamp=1 立着没开，2 开着
    ID[0]=13; lx2,ly2=-.105,.245; on=A['lamp']==2; mat('shade',4,0xf3dfb4 if on else 0xd8ccb4,rough=.9,trans=.35,emit=2.6 if on else 0.)
    lathe([(0,.002),(.052,.002),(.054,.010),(.020,.020),(.010,.030),(.0075,.06),(.0075,.225),(0,.226)],'brass',P(lx2,ly2)); lathe([(.092,.205),(.058,.330),(.056,.330),(.090,.205)],'shade',P(lx2,ly2),n=40)
    if on:
        q=bpy.data.lights.new('bulb','POINT'); q.energy=5.5; q.color=hexc(0xffbe78); q.shadow_soft_size=.05; qo=bpy.data.objects.new('bulb',q); qo.location=P(lx2,ly2,.20); sc.collection.objects.link(qo)
        q=bpy.data.lights.new('up','POINT'); q.energy=1.4; q.color=hexc(0xffc890); q.shadow_soft_size=.05; qo=bpy.data.objects.new('up',q); qo.location=P(lx2,ly2,.37); sc.collection.objects.link(qo)
if A['bench']:
    # 12 平板：网页开着
    ID[0]=12; tx,ty,tr_=-.065,.075,-.09; TR=np.array(Matrix.Rotation(tr_,3,'Z')); tq=lambda a,b,c:tuple(np.array([tx,ty,TOP+c])+TR@np.array([a,b,0]))
    box(tq(0,0,.0045),(.262,.186,.009),'dark',(0,0,tr_),bev=.004); box(tq(0,0,.0093),(.246,.170,.0006),'paper',(0,0,tr_))
    at2=lambda a,b,w_,h_,m,k=0: box(tq(a,b,.0099+k*.0003),(w_,h_,.0005),m,(0,0,tr_))
    at2(0,.074,.246,.022,'page'); at2(-.045,.045,.120,.012,'ink'); at2(-.060,.028,.090,.005,'rule'); at2(-.052,.018,.106,.005,'rule'); at2(-.050,-.030,.112,.074,'kraft'); at2(-.082,-.058,.034,.005,'ink',1)
    # 网页上被看着的那一格：剩余名额 12
    tc=bpy.data.curves.new('n','FONT'); tc.body='12'; tc.size=.082; tc.align_x='CENTER'; tc.align_y='CENTER'; tc.offset=.0016; to=bpy.data.objects.new('n',tc); sc.collection.objects.link(to); me_=to.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V_=np.array([tq(-.044+v.co.x,-.027+v.co.y,.0112) for v in me_.vertices]); F_=[tuple(p.vertices) for p in me_.polygons]; bpy.data.objects.remove(to); put(mesh('n12',V_,F_,'inkr'));  at2(.066,-.005,.086,.112,'tin'); at2(.066,-.032,.086,.040,'leafp' if 'leafp' in M else 'terra',1)
log('table')

# ---------- 花园 ----------
ID[0]=0; GZ=.05
def cloud(cx,cy,cz,rx_,ry_,rz_,n,size,cols,name='bush',up=.4,seed=0):
    r=np.random.default_rng(seed); d=r.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1)[:,None]; lump=1+.22*np.sin(d[:,0]*7+seed)*np.sin(d[:,2]*6+seed*2)+.16*np.sin(d[:,1]*11+seed); q=d*(r.uniform(.72,1.,n)*lump)[:,None]*np.array([rx_,ry_,rz_])+np.array([cx,cy,cz])
    nn=d+r.normal(size=(n,3))*.5+np.array([0,0,up]); nn/=np.linalg.norm(nn,axis=1)[:,None]; t=np.cross(nn,r.normal(size=(n,3))); t/=np.linalg.norm(t,axis=1)[:,None]; b=np.cross(nn,t); s=size*r.uniform(.6,1.35,n)[:,None]
    v=np.stack([q-t*s,q-b*s*.55,q+t*s,q+b*s*.55],1).reshape(-1,3); f=np.arange(4*n).reshape(-1,4); C=np.array([hexc(c) for c in cols])[r.integers(len(cols),size=n)]*(.72+.42*np.clip(d[:,2:3]*.5+.5,0,1)+r.normal(size=(n,1))*.08); put(mesh('cloud',v,f,name,None,np.clip(np.repeat(C,4,0),0,1),False))
GR=[0x829c5a,0x9aab68,0x6f8c58,0xaeb878]; DK=[0x5f7d56,0x708b5e,0x557354]
n=140; u=np.linspace(-1,1,n); yy=np.linspace(0,1,n)**2; X,Y=np.meshgrid(u,yy,indexing='ij'); gx_=X*(4+Y*60); gy_=.9+Y*70; gz=GZ+.10*np.sin(gx_*.9)*np.sin(gy_*.7)+np.clip(gy_-14,0,None)*.035; i=np.arange(n-1)[:,None]*n+np.arange(n-1)[None]
nz=np.sin(gx_*3.1+gy_*1.7)*np.sin(gy_*2.3-gx_)*.5+rng.normal(size=X.shape)*.25; C=hexc(0x8fa35c)*(1+.16*nz[...,None])+hexc(0xd2c98a)*.10; put(mesh('grass',np.stack([gx_,gy_,gz],-1).reshape(-1,3),np.stack([i,i+n,i+n+1,i+1],-1).reshape(-1,4),'grass',None,np.clip(C,0,1).reshape(-1,3)))
pp=np.array([(.5,1.2),(.15,2.6),(-.55,4.2),(-.75,6.2),(.0,8.6),(1.2,11.5)]); k=np.linspace(0,1,60); px_=np.interp(k,np.linspace(0,1,6),pp[:,0]); py_=np.interp(k,np.linspace(0,1,6),pp[:,1]); v=[];f=[]
for j in range(60): w=.34-.06*k[j]; v+=[(px_[j]+q*w,py_[j],.012+GZ+.10*math.sin(.9*(px_[j]+q*w))*math.sin(.7*py_[j])) for q in(-1,1)]
put(mesh('path',v,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(59)],'path'))
for a in [(-1.7,2.4,.35,.75,.6,.50,2600,.050,GR,1),(-2.7,3.3,.55,1.0,.8,.75,2600,.060,DK,2),(1.55,2.5,.30,.70,.55,.42,2600,.045,GR,3),(2.6,3.6,.55,1.0,.8,.75,2400,.06,DK+GR,4),(-1.9,5.6,.5,1.1,.7,.7,2200,.07,GR,5),(1.8,5.8,.45,1.1,.7,.62,2200,.07,DK,6),(-4.3,8.5,.7,1.5,1.0,1.0,2600,.10,DK+GR,7),(4.2,8.8,.7,1.5,1.0,.95,2600,.10,GR,8)]: cloud(*a[:9],seed=a[9])
for x in np.linspace(-9,9,15): cloud(x+rng.normal()*.2,13.2+rng.normal()*.2,.55,.95,.5,.62,900,.12,DK+GR,seed=int(x*9)+90)
def tree(x,y,h,r,cols,seed): tube([(x,y,0),(x+.1,y,h*.5),(x-.05,y,h*.9)],.11*h/4,'bark',8,.05); q=np.random.default_rng(seed); [cloud(x+q.normal()*r*.6,y+q.normal()*r*.4,h+q.normal()*r*.35,r*.75,r*.7,r*.6,3200,.075*r/1.2,cols,seed=seed*7+i) for i in range(6)]
tree(-6.6,13.5,3.4,1.6,GR,21); tree(6.4,15.0,3.0,1.6,[0xa3a45a,0xb9a95f,0x8b9a55],22); tree(2.6,24,3.1,1.7,GR+DK,23); tree(-1.9,27,2.6,1.5,DK+GR,24)
def bed(cx,cy,w,d,n,cols,h,size,seed):
    r=np.random.default_rng(seed)
    for i in range(n):
        x=cx+r.uniform(-w,w); y=cy+r.uniform(-d,d); hh=h*r.uniform(.6,1.15); c=cols[r.integers(len(cols))]
        cloud(x,y,GZ+.1+hh,size,size,size*(.75 if h<.5 else 2.6),34,size*.62,[c,c],name='petal',seed=seed*100+i)
        if i%2==0: cloud(x,y,GZ+.05+hh*.45,size*.9,size*.9,hh*.5,60,size*.7,GR,seed=seed*200+i)
bed(-1.25,1.9,.75,.45,46,[0xf0b9a0,0xe58f6e,0xf7e6d2,0xf4ede0],.42,.045,1); bed(1.35,2.05,.75,.45,46,[0xf6efe0,0xe9bf62,0xf2dfa6,0xdf7f5d],.36,.042,2); bed(-1.9,3.2,.8,.4,26,[0x8d95cc,0xa9a3d4,0x7480bd],.85,.050,3); bed(1.95,3.4,.8,.4,26,[0xb59ac8,0x8d95cc,0xe7c9d4],.80,.050,4); bed(-1.6,5.0,.9,.5,40,[0xf2c9b2,0xf7ead8,0xe8a07c],.6,.07,5); bed(1.5,5.1,.8,.5,40,[0xf3e3b4,0xe9bf62,0xf7efe0],.55,.07,6); bed(.7,7.4,1.6,.5,40,[0xe99f80,0xf4ddcb,0xb6a3cf],.55,.09,7)
for x in np.linspace(-7,7,57): box((x,11.6,.62),(.10,.03,.95),'fence')
for z in(.38,.85): box((0,11.63,z),(14.2,.03,.07),'fence')
n=90; a=np.linspace(-1.2,1.2,n); H=lambda t,s,b: b+s*(.55*np.sin(t*4.1+s)+.3*np.sin(t*9.3+2*s)+.12*np.sin(t*23+s))
for D_,s,b,c in((160,7.,13.,0x9fb0b8),(95,4.5,6.,0x8ea392)):
    h=H(a,s,b); v=np.concatenate([np.stack([D_*np.sin(a),D_*np.cos(a),np.full(n,-5.)],-1),np.stack([D_*np.sin(a),D_*np.cos(a),h],-1)]); put(mesh('hill',v,[(j,j+1,n+j+1,n+j) for j in range(n-1)],'hill',None,np.tile(hexc(c),(2*n,1))))
log('garden')

# ---------- 光 ----------
sun=bpy.data.lights.new('sun','SUN'); so=bpy.data.objects.new('sun',sun); sc.collection.objects.link(so); w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
HOUR=dict(morning=((-.62,.92,.62),0xffe2b8,5.2,0xcfd9de,1.05,(9.,0xfff0dc)),evening=((-.9,.75,.16),0xffb070,2.2,0x8f97b8,.55,(3.,0xffd9b0)))
d,cl,st,sky,bs,(fill,fc)=HOUR[A['hour']]; so.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler(); sun.color=hexc(cl); sun.energy=st; sun.angle=.03; bg.inputs['Color'].default_value=(*hexc(sky),1); bg.inputs['Strength'].default_value=bs
ar=bpy.data.lights.new('fill','AREA'); ar.energy=fill; ar.size=2.4; ar.color=hexc(fc); ao=bpy.data.objects.new('fill',ar); ao.location=(.3,-1.9,2.3); ao.rotation_euler=(Vector((.3,-1.9,2.3))-Vector((0,.1,.75))).to_track_quat('Z','Y').to_euler(); sc.collection.objects.link(ao)
# ---------- 拍 ----------
VIEW=dict(bench=((.03,-.60,2.02),(.03,-.115,.75),30.,13/7),pots=((.62,-.74,1.24),(.80,.10,.86),36.,13/7),dusk=((-.05,-1.78,1.52),(.0,.34,1.02),27.,13/7),sill=((.34,-.62,1.34),(.10,1.3,.98),27.,13/7),hero=((.02,-1.46,1.44),(.02,.30,.985),28.,13/7),desk=((.10,-1.02,1.62),(.06,-.10,.75),30.,13/7),cup=((-.34,-.92,1.12),(-.30,.0,.86),40.,13/7),wide=((.0,-2.0,1.62),(.0,.35,1.02),27.,13/7))
loc,tgt,lens,asp=VIEW[A['view']]; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=loc; co.rotation_euler=(Vector(loc)-Vector(tgt)).to_track_quat('Z','Y').to_euler(); cam.lens=lens; cam.clip_end=1000; cam.clip_start=.02
r=sc.render; r.engine='CYCLES'; r.resolution_x=A['w']; r.resolution_y=int(round(A['w']/asp)); r.resolution_percentage=100; r.film_transparent=True
pf=bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type='METAL'; pf.get_devices()
for q in pf.devices: q.use=q.type=='METAL'
cy=sc.cycles; cy.device='GPU'; cy.samples=A['spp']; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=5; cy.use_adaptive_sampling=True; cy.sample_clamp_indirect=4; cy.tile_size=1024
vl=sc.view_layers[0]; vl.use_pass_z=True; vl.use_pass_normal=True; vl.use_pass_material_index=True; vl.use_pass_object_index=True
im=r.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='32'
import OpenImageIO as oiio
os.makedirs(A['out'],exist_ok=True); fn=os.path.join(A['out'],'s.exr'); r.filepath=fn; bpy.ops.render.render(write_still=True); log('render')
I=oiio.ImageInput.open(fn); PX={}; k=0
while I.seek_subimage(k,0):
    sp=I.spec(); a=np.asarray(I.read_image(k,0,0,sp.nchannels,'float')).reshape(sp.height,sp.width,sp.nchannels)
    for c,nm in enumerate(sp.channelnames): PX[nm]=a[...,c]
    k+=1
I.close(); print(list(PX)[:24])
g=lambda s: next(PX[k] for k in PX if k.endswith(s)); h_,w_=g('Combined.R').shape
np.stack([g('Combined.'+c) for c in 'RGBA'],-1).astype(np.float16).tofile(A['out']+'/lit.f16')
z=g('Depth.Z' if any(k.endswith('Depth.Z') for k in PX) else '.V'); np.stack([g('Normal.X'),g('Normal.Y'),g('Normal.Z'),np.minimum(z,1e4)],-1).astype(np.float32).tofile(A['out']+'/aux.f32')
idx=[k for k in PX if 'Material' in k][0]; ido=[k for k in PX if 'Object' in k][0]
np.round(PX[idx]).astype(np.uint8).tofile(A['out']+'/kind.u8'); np.round(PX[ido]).astype(np.uint8).tofile(A['out']+'/obj.u8')
m=co.matrix_world.to_3x3(); json.dump(dict(w=w_,h=h_,right=list(m.col[0]),up=list(m.col[1]),view=A['view']),open(A['out']+'/meta.json','w')); os.remove(fn); log('done',w_,h_)
