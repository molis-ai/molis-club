# 建模和出图的小工具。取自 Tool 的 table.py（2026-12-25 04:44），画室和海边两个场景共用。
import bpy, os, json, math, time
import numpy as np
from mathutils import Vector, Matrix
T0=time.time(); log=lambda *a: print('[%5.1fs]'%(time.time()-T0),*a,flush=True)
PI=math.pi; rng=np.random.default_rng(7)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc=bpy.context.scene
def hexc(h):
    c=np.array([(h>>16&255),(h>>8&255),h&255])/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# 笔法编号：1 墙和布 2 沙和海 3 叶 4 器物 5 横着走的木头 6 纸 7 地板
M={}
def mat(name,kind,color=None,rough=.7,noise=0.,nscale=20.,spec=.3,trans=0.,emit=0.,stretch=None,image=None,vcol=False):
    m=bpy.data.materials.new(name); m.pass_index=kind; m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec
    if vcol: a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='Col'; src=a.outputs['Color']
    elif image: t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(image); src=t.outputs['Color']
    else: c=nt.nodes.new('ShaderNodeRGB'); c.outputs[0].default_value=(*hexc(color),1); src=c.outputs[0]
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
def mesh(name,v,f,mats,smooth=True,uv=None,col=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,p)) for p in v],[],[tuple(map(int,q)) for q in f]); me.materials.append(M[mats])
    me.polygons.foreach_set('use_smooth',np.full(len(me.polygons),bool(smooth)))
    if uv is not None:
        l=me.uv_layers.new(name='UV'); l.data.foreach_set('uv',np.array([uv[i] for q in f for i in q],np.float32).ravel())
    if col is not None:
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([col,np.ones((len(col),1))],1).astype(np.float32).ravel())
    me.update(); return me
ID=[0]
def put(me,loc=(0,0,0),rot=(0,0,0),s=1.):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=rot if hasattr(rot,'__len__') else (0,0,rot); o.scale=(s,)*3 if np.isscalar(s) else s; o.pass_index=ID[0]; sc.collection.objects.link(o); return o
def box(c,d,m,rot=(0,0,0),bev=0.):
    x,y,z=[q/2 for q in d]; v=[(a*x,b*y,e*z) for e in(-1,1) for b in(-1,1) for a in(-1,1)]
    o=put(mesh('box',v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m,False),c,rot)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    return o
def lathe(prof,m,loc,n=48,rot=(0,0,0),s=1.):
    p=np.array(prof,float); a=np.linspace(0,2*PI,n,endpoint=False); k=len(p)
    v=np.stack([np.outer(p[:,0],np.cos(a)),np.outer(p[:,0],np.sin(a)),np.repeat(p[:,1:2],n,1)],-1).reshape(-1,3)
    i=np.arange(k-1)[:,None]*n+np.arange(n)[None]; j=np.arange(k-1)[:,None]*n+(np.arange(n)[None]+1)%n
    return put(mesh('lathe',v,np.stack([i,j,j+n,i+n],-1).reshape(-1,4),m),loc,rot,s)
def spline(p,n):
    p=np.array(p,float); k=np.linspace(0,len(p)-1,n); i=np.clip(k.astype(int),0,len(p)-2); f=(k-i)[:,None]; Q=lambda j:p[np.clip(j,0,len(p)-1)]; a,b,c,d=Q(i-1),Q(i),Q(i+1),Q(i+2)
    return .5*(2*b+(-a+c)*f+(2*a-5*b+4*c-d)*f**2+(-a+3*b-3*c+d)*f**3)
def tube(pts,r,m,n=8,rend=None,loc=(0,0,0)):
    p=np.array(pts,float); p=spline(p,24) if 4<=len(p)<=7 else p; k=len(p); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; up=np.array([.01,.3,1.]); s=np.cross(t,up); s/=np.linalg.norm(s,axis=1)[:,None]+1e-9; u=np.cross(s,t)
    R=np.linspace(r,rend if rend is not None else r,k)[:,None,None]; a=np.linspace(0,2*PI,n,endpoint=False)
    v=(p[:,None]+R*(s[:,None]*np.cos(a)[None,:,None]+u[:,None]*np.sin(a)[None,:,None])).reshape(-1,3); v=np.concatenate([v,p[:1],p[-1:]])
    i=np.arange(k-1)[:,None]*n+np.arange(n)[None]; j=np.arange(k-1)[:,None]*n+(np.arange(n)[None]+1)%n; F=[tuple(q) for q in np.stack([i,j,j+n,i+n],-1).reshape(-1,4)]
    F+=[((q+1)%n,q,k*n) for q in range(n)]+[((k-1)*n+q,(k-1)*n+(q+1)%n,k*n+1) for q in range(n)]
    return put(mesh('tube',v,F,m),loc)
def sun(d,color,power,angle=.02):
    l=bpy.data.lights.new('sun','SUN'); o=bpy.data.objects.new('sun',l); sc.collection.objects.link(o); o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler(); l.color=hexc(color); l.energy=power; l.angle=angle
def area(at,to,size,color,power,sizey=None):
    l=bpy.data.lights.new('area','AREA'); o=bpy.data.objects.new('area',l); sc.collection.objects.link(o); o.location=at; o.rotation_euler=(Vector(at)-Vector(to)).to_track_quat('Z','Y').to_euler(); l.color=hexc(color); l.energy=power; l.size=size
    if sizey: l.shape='RECTANGLE'; l.size_y=sizey
def world(color,power):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs['Color'].default_value=(*hexc(color),1); b.inputs['Strength'].default_value=power
def shoot(out,w,aspect,spp,loc,tgt=None,lens=35.,shift=(0,0),clear=True):
    """tgt 为空时镜头正对墙：墙上的框就是正正的长方形，网页上的纸能严丝合缝放进去。"""
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=loc
    co.rotation_euler=(PI/2,0,0) if tgt is None else (Vector(loc)-Vector(tgt)).to_track_quat('Z','Y').to_euler()
    cam.lens=lens; cam.shift_x,cam.shift_y=shift; cam.clip_end=1000; cam.clip_start=.02; cam.sensor_fit='HORIZONTAL'
    r=sc.render; r.engine='CYCLES'; r.resolution_x=w; r.resolution_y=int(round(w/aspect)); r.resolution_percentage=100; r.film_transparent=clear
    pf=bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type='METAL'; pf.get_devices()
    for q in pf.devices: q.use=q.type=='METAL'
    cy=sc.cycles; cy.device='GPU'; cy.samples=spp; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=6; cy.use_adaptive_sampling=True; cy.sample_clamp_indirect=4; cy.tile_size=1024
    sc.view_settings.view_transform='Raw'
    vl=sc.view_layers[0]; vl.use_pass_z=True; vl.use_pass_normal=True; vl.use_pass_material_index=True
    im=r.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='32'
    import OpenImageIO as oiio
    os.makedirs(out,exist_ok=True); fn=os.path.join(out,'s.exr'); r.filepath=fn; bpy.ops.render.render(write_still=True); log('render')
    I=oiio.ImageInput.open(fn); PX={}; k=0
    while I.seek_subimage(k,0):
        sp=I.spec(); a=np.asarray(I.read_image(k,0,0,sp.nchannels,'float')).reshape(sp.height,sp.width,sp.nchannels)
        for c,nm in enumerate(sp.channelnames): PX[nm]=a[...,c]
        k+=1
    I.close(); g=lambda s: next(PX[k] for k in PX if k.endswith(s)); h,ww=g('Combined.R').shape
    np.stack([g('Combined.'+c) for c in 'RGBA'],-1).astype(np.float16).tofile(out+'/lit.f16')
    z=g('Depth.Z' if any(k.endswith('Depth.Z') for k in PX) else '.V'); np.stack([g('Normal.X'),g('Normal.Y'),g('Normal.Z'),np.minimum(z,1e4)],-1).astype(np.float32).tofile(out+'/aux.f32')
    np.round(PX[[k for k in PX if 'Material' in k][0]]).astype(np.uint8).tofile(out+'/kind.u8')
    m=co.matrix_world.to_3x3(); bpy.context.view_layer.update(); m=co.matrix_world.to_3x3(); C=co.matrix_world.translation
    # 地板往里走的消失点，画地板时笔跟着它走
    f=-m.col[2]; q=Vector((0,1,0)); k=q.dot(f); a=ww/h; vp=[.5,.5] if k<=1e-4 else [.5+lens/36*q.dot(m.col[0])/k-shift[0],.5+(lens/36*q.dot(m.col[1])/k-shift[1])*a]
    json.dump(dict(w=ww,h=h,right=list(m.col[0]),up=list(m.col[1]),vp=vp),open(out+'/meta.json','w')); os.remove(fn); log('done',ww,h)
