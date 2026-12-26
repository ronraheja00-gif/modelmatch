# Turns the figure into metal and draws it. Needs Python with bpy (Blender). Run after figure.py:
# python render.py "$PWD/frame-" 1920 1080 14 -15,-12.5,-10,-7.5,-5,-2.5,0,2.5,5,7.5,10,12.5,15
import bpy,numpy as np,sys,math,os
from mathutils import Vector
M=np.load('figure.npz');out=sys.argv[1];W,H,spp=map(int,sys.argv[2:5]);yaws=[float(x) for x in sys.argv[5].split(',')];LV=int(sys.argv[6]) if len(sys.argv)>6 else 4
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
v=M['v'];f=M['f'];c=v[f].mean(1);f=f[(c[:,1]>5.2)&(np.abs(c[:,0])<2.9)&(c[:,2]>-.9)]
u,inv=np.unique(f,return_inverse=True);v=v[u];f=inv.reshape(f.shape)
me=bpy.data.meshes.new('m');me.from_pydata(np.stack([v[:,0],-v[:,2],v[:,1]],1).tolist(),[],f.tolist())
o=bpy.data.objects.new('m',me);sc.collection.objects.link(o);m=o.modifiers.new('s','SUBSURF');m.render_levels=m.levels=LV
dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o)
n=len(me.vertices);P=np.empty(n*3,np.float32);me.vertices.foreach_get('co',P);P=P.reshape(-1,3);N=np.empty(n*3,np.float32);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
x,y,z=P[:,0],P[:,2],-P[:,1];A=np.abs(x)
def spline(p,k=10):
    p=np.array(p,float);q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);r=[]
    for a,b,c_,d in zip(q,q[1:],q[2:],q[3:]):
        for t in np.linspace(0,1,k,endpoint=False): r.append(.5*((2*b)+(c_-a)*t+(2*a-5*b+4*c_-d)*t*t+(3*b-a-3*c_+d)*t**3))
    return np.array(r+[p[-1]])
def dist(pts):
    r=np.full(n,9.,np.float32)
    for a,b in zip(pts,pts[1:]):
        d=b-a;h=np.clip(((A-a[0])*d[0]+(y-a[1])*d[1])/max(d@d,1e-9),0,1);r=np.minimum(r,np.hypot(A-a[0]-d[0]*h,y-a[1]-d[1]*h))
    return r
face=(z>.80)&(y>6.98);neck=(y<7.12)&(z>.0)&(z<1.32)&~face;chest=(y<6.75)&(N[:,1]<.35)
cut=np.zeros(n,np.float32)
def seam(pts,mask,w=.0075,smooth=True):
    global cut
    d=dist(spline(pts) if smooth else np.array(pts,float));d[~mask]=9;cut=np.maximum(cut,np.clip(1.6-d/w,0,1))
seam([(.66,7.93),(.55,7.70),(.42,7.50),(.33,7.36),(.285,7.22),(.29,7.00)],face,.0055)      # cheek to chin
seam([(0,6.42),(.16,6.50),(.60,6.60),(.90,6.585),(1.20,6.545)],chest,.0065);seam([(0,6.42),(0,5.0)],chest,.008)
ring=y-.42*A*A                                                                          # ribs round the neck
for q in np.arange(6.66,6.95,.072):
    d=np.abs(ring-q);d[~(neck&(y<7.08)&(A<.66))]=9;cut=np.maximum(cut,np.clip(1.6-d/.0085,0,1)*np.clip((.66-A)/.12,0,1))
P=P-N*(cut*.017)[:,None];me.vertices.foreach_set('co',P.ravel())
B=np.array([(.62,7.86),(.52,7.66),(.40,7.50),(.31,7.36),(.265,7.22),(.27,7.02)])
inner=(A<np.interp(-y,-B[:,1],B[:,0]))&face
rib=neck&(ring>6.66)&(ring<6.95)&(A<.64)
tone=np.where(inner,.55,np.where(rib,.25,.75)).astype(np.float32)*(1-.8*cut)
at=me.attributes.new('tone','FLOAT','POINT');at.data.foreach_set('value',tone)
me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool));me.update()
def node(nt,t,**k):
    q=nt.nodes.new(t)
    for a,b in k.items(): q.inputs[a.replace('_',' ')].default_value=b
    return q
def mat(name,base,metal,rough,coat=0,emit=0):
    t=bpy.data.materials.new(name);t.use_nodes=True;p=t.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(base,)*3+(1,);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;p.inputs['Coat Weight'].default_value=coat;p.inputs['Coat Roughness'].default_value=.05
    if emit:p.inputs['Emission Color'].default_value=(1,1,1,1);p.inputs['Emission Strength'].default_value=emit
    return t
sk=mat('skin',.1,.72,.4);nt=sk.node_tree;p=nt.nodes['Principled BSDF'];L=nt.links.new
a=nt.nodes.new('ShaderNodeAttribute');a.attribute_name='tone';mr=node(nt,'ShaderNodeMapRange',To_Min=.012,To_Max=.115);L(a.outputs['Fac'],mr.inputs['Value']);L(mr.outputs['Result'],p.inputs['Base Color'])
tc=nt.nodes.new('ShaderNodeTexCoord');big=node(nt,'ShaderNodeTexNoise',Scale=3.2,Detail=9,Roughness=.65);L(tc.outputs['Object'],big.inputs['Vector']);rr=node(nt,'ShaderNodeMapRange',From_Min=.3,From_Max=.7,To_Min=.36,To_Max=.52);L(big.outputs['Fac'],rr.inputs['Value']);L(rr.outputs['Result'],p.inputs['Roughness'])
vo=node(nt,'ShaderNodeTexVoronoi',Scale=150);fi=node(nt,'ShaderNodeTexNoise',Scale=170,Detail=6);L(tc.outputs['Object'],vo.inputs['Vector']);L(tc.outputs['Object'],fi.inputs['Vector'])
mx=node(nt,'ShaderNodeMath');mx.operation='ADD';L(vo.outputs['Distance'],mx.inputs[0]);L(fi.outputs['Fac'],mx.inputs[1]);bp=node(nt,'ShaderNodeBump',Strength=.05,Distance=.004);L(mx.outputs['Value'],bp.inputs['Height']);L(bp.outputs['Normal'],p.inputs['Normal'])
me.materials.clear();me.materials.append(sk);body=bpy.data.objects.new('body',me);sc.collection.objects.link(body)
# visor: a curved sheet of black glass, with a strip of light along its lower edge
T=np.linspace(-1.75,1.75,161);a_=np.abs(T)
def low(t): return 7.965+.075*np.exp(-(t/.17)**4)
S=np.linspace(0,1,24);vv=[];K=len(S)
for t in T:
    for s in S:
        yy=low(t)+(8.62-low(t))*s;puff=.02*np.sin(np.pi*s)
        vv.append(((.80+puff)*np.sin(t),-(.60+(1.13+puff)*np.cos(t)),yy))
ff=[(i*K+j,(i+1)*K+j,(i+1)*K+j+1,i*K+j+1) for i in range(len(T)-1) for j in range(K-1)]
gm=bpy.data.meshes.new('g');gm.from_pydata(vv,[],ff);gm.polygons.foreach_set('use_smooth',np.ones(len(ff),bool));gm.materials.append(mat('glass',.004,0,.05,1));go=bpy.data.objects.new('g',gm);sc.collection.objects.link(go);sd=go.modifiers.new('t','SOLIDIFY');sd.thickness=.035;bv=go.modifiers.new('b','BEVEL');bv.width=.008;bv.segments=3
parts=[go];led=mat('led',1,0,.3,emit=9)
for sg in(-1,1):                                                                        # two eyes behind the glass
    cu=bpy.data.curves.new('l','CURVE');cu.dimensions='3D';cu.bevel_depth=.0105;cu.use_fill_caps=True;sp=cu.splines.new('POLY');Q=np.linspace(.27,.66,30)*sg;sp.points.add(len(Q)-1)
    for q,t in zip(sp.points,Q): q.co=(.835*np.sin(t),-(.60+1.166*np.cos(t)),8.105+.05*(abs(t)-.27),1)
    lo=bpy.data.objects.new('l',cu);cu.materials.append(led);sc.collection.objects.link(lo);parts.append(lo)
# head turns, shoulders stay: weight by height
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
pv=P.copy();rad=np.hypot(pv[:,0],pv[:,1]+.55);wgt=ss(6.45,7.15,pv[:,2])*np.maximum(1-ss(.55,1.15,rad),ss(7.05,7.3,pv[:,2]));wgt=np.maximum(wgt,ss(6.93,7.05,pv[:,2])*ss(.55,.95,-pv[:,1]));AX=(0,-.55)
def turn(w,deg):
    r=np.radians(deg)*w;X=pv[:,0]-AX[0];Y=pv[:,1]-AX[1];return np.stack([AX[0]+X*np.cos(r)-Y*np.sin(r),AX[1]+X*np.sin(r)+Y*np.cos(r),pv[:,2]],1)
hp=bpy.data.objects.new('p',None);hp.location=(AX[0],AX[1],0);sc.collection.objects.link(hp)
for q in parts: q.parent=hp;q.location=(-AX[0],-AX[1],0)
only=bpy.data.collections.new('only');only.objects.link(body)
def area(loc,to,size,power,sy=None,glass=True):
    l=bpy.data.lights.new('a','AREA');l.energy=power;l.size=size
    if sy:l.shape='RECTANGLE';l.size_y=sy
    b=bpy.data.objects.new('a',l);b.location=loc;b.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(b)
    if not glass: b.light_linking.receiver_collection=only                              # keeps this light out of the glass
c=Vector((0,-.9,7.1))
area(c+Vector((0,-2.3,4.4)),c+Vector((0,-.2,0)),.9,330)                                    # hard light from above, as in a studio portrait
for sg in(-1,1): area(c+Vector((4.4*sg,1.9,1.2)),c+Vector((.4*sg,0,-.2)),.5,130,3.2,False)
glass=bpy.data.collections.new('glass');glass.objects.link(go)
area(c+Vector((-4.6,-2.2,.4)),c+Vector((0,-.3,-.1)),.5,34,2.4,False);area(c+Vector((4.6,-2.2,.4)),c+Vector((0,-.3,-.1)),.5,20,2.4,False)
area(c+Vector((0,-5.5,-1.6)),c+Vector((0,0,-.35)),1.6,46)                                  # soft fill so the mouth, chin and neck still read
for sg in(-1,1):                                                                        # a dim sheen for the glass alone
    area(c+Vector((6.4*sg,.6,.6)),c+Vector((0,0,.8)),2.4,12,4);sc.collection.objects[-1].light_linking.receiver_collection=glass
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True
bg=wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground');bg.inputs[0].default_value=(0,0,0,1);bg.inputs[1].default_value=0
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.sensor_width=36
co.location=(0,-12.5,6.65);co.rotation_euler=(Vector((0,-1.3,7.20))-co.location).to_track_quat('-Z','Y').to_euler();cam.lens=36*11.2/3.72
r=sc.render;r.engine='CYCLES';sc.cycles.samples=spp;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5;r.resolution_x=W;r.resolution_y=H;r.image_settings.color_mode='RGBA';r.film_transparent=True;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - High Contrast'
for i,deg in enumerate(yaws):
    me.vertices.foreach_set('co',turn(wgt,deg).astype(np.float32).ravel());me.update();hp.rotation_euler=(0,0,math.radians(deg))
    r.filepath=out if len(yaws)==1 else f'{out}{i:02d}.png';bpy.ops.render.render(write_still=True)
