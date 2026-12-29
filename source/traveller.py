"""Sky Ocean • build the traveller, armature and reversible journal action.
Run with Blender 5.3 in background mode. Scene units are metres, Y-up in
the character design and glTF, Z-up inside Blender.
"""
import bpy, bmesh, math, random, traceback
from math import pi, sin, cos, sqrt
from mathutils import Vector as V, Quaternion as Q, Euler
from pathlib import Path
root=Path(__file__).resolve().parent.parent
random.seed(18)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.render.fps=24
scene.frame_start=1
scene.frame_end=121
scene.unit_settings.system='METRIC'
def xyz(p):return (p[0],-p[2],p[1])
def col(h):
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def mix(a,b,k):return a+(b-a)*k
def ease(x):x=max(0,min(1,x));return x*x*(3-2*x)
def quat(x=0,y=0,z=0):return Euler((x,y,z),'XYZ').to_quaternion()
def direction(a,b):return V((0,-1,0)).rotation_difference((V(b)-V(a)).normalized())
bones={}
def joint(name,loc,parent=None):
    bones[name]=(V(loc),parent)
    return name
verts=[];faces=[];colors=[];groups=[]
surface=[];uv_custom={}
def finish(name):
    global active
    active=name
finish('cloth')
def add(p,h,b,light=1):
    verts.append(xyz(p))
    surface.append(active)
    colors.append(tuple(c*light for c in col(h))+(1.,))
    groups.append({b:1.} if isinstance(b,str) else b)
    return len(verts)-1
def skin(rows,seal=True):
    n=len(rows[0])
    for lower,upper in zip(rows,rows[1:]):
        for i in range(n):
            j=(i+1)%n
            faces.append((lower[i],upper[i],upper[j],lower[j]))
    if seal:
        faces.append(tuple(rows[0]))
        faces.append(tuple(reversed(rows[-1])))
def signed(x,p):return math.copysign(abs(x)**p,x)
def rings(b,h,sections,n=12,power=1.,jitter=0,rot=None):
    rows=[]
    for k,(x,y,z,rx,rz,*s) in enumerate(sections):
        row=[]
        for i in range(n):
            a=2*pi*i/n
            j=1+random.uniform(-jitter,jitter)
            p=V((rx*signed(cos(a),power)*j,0,rz*signed(sin(a),power)*j))
            if rot:p=rot@p
            row.append(add(p+V((x,y,z)),h,b,(s[0] if s else 1.)*(1+.025*sin(3*a))))
        rows.append(row)
    skin(rows)
def egg(b,h,c,r,n=12,m=7,rot=None):
    rows=[]
    for j in range(m+1):
        lat=pi*(j/m-.5)*.999
        row=[]
        for i in range(n):
            a=2*pi*i/n
            v=V((r[0]*cos(a)*cos(lat),r[1]*sin(lat),r[2]*sin(a)*cos(lat)))
            row.append(add(V(c)+(rot@v if rot else v),h,b))
        rows.append(row)
    skin(rows)
def block(b,h,c,r,d=.12):
    x,y,z=c;w,l,q=r
    rings(b,h,[(x,y+l*k,z,w*factor,q*factor) for k,factor in [(-1,1-d),(-1+d,1),(1-d,1),(1,1-d)]],12,.34)
def cord(b,h,pts,r=.005,n=7):
    rows=[]
    for i,point in enumerate(pts):
        axis=(V(pts[min(len(pts)-1,i+1)])-V(pts[max(0,i-1)])).normalized()
        normal=axis.cross(V((0,0,1)) if abs(axis.z)<.87 else V((1,0,0))).normalized()
        tangent=normal.cross(axis)
        radius=r[i] if isinstance(r,list) else r
        rows.append([add(V(point)+radius*(normal*cos(k*2*pi/n)+tangent*sin(k*2*pi/n)),h,b) for k in range(n)])
    skin(rows)
def ring(b,h,c,rx,rz,r):
    cord(b,h,[(c[0]+rx*cos(a*pi/10),c[1],c[2]+rz*sin(a*pi/10)) for a in range(21)],r)
jeans='323749';fold='20243a';jacket='213651';navy='10233d';piping='446088'
skinTone='da905c';hair='131c2b';red='c52e19';gold='efa747';leather='70432a';seam='b37a42';boot='482d22'
pelvis=joint('Hips',(0,.91,0));body=joint('Spine',(0,1.045,0),pelvis)
neck=joint('Neck',(0,1.51,-.014),body);head=joint('Head',(0,1.58,-.03),neck)
rings(pelvis,jeans,[(0,.848,0,.133,.081),(0,.93,0,.172,.123),(0,1.065,0,.146,.103)],16,.8)
for side in (-1,1):
    name='L' if side<0 else 'R'
    finish('cloth')
    x=side*.095
    upper=joint('Thigh'+name,(x,.912,0),pelvis)
    lower=joint('Shin'+name,(x*1.21,.504,-.033),upper)
    foot=joint('Boot'+name,(x*1.42,.12,side*-.048),lower)
    rings(upper,jeans,[(x*1.22,.477,-.034,.069,.082,.83),(x*1.22,.52,-.032,.085,.09),(x*1.18,.57,-.017,.074,.086,.8),(x*1.2,.60,-.026,.092,.098),(x*1.13,.64,-.018,.083,.087,.88),(x,.8,0,.094,.118),(x,.91,0,.092,.117),(x,.98,0,.074,.089)],28,.88,.009)
    rings(lower,jeans,[(x*1.42,.151,-side*.04,.054,.056),(x*1.41,.202,-side*.039,.071,.069),(x*1.4,.224,-side*.034,.062,.062,.65),(x*1.38,.251,-side*.03,.076,.074),(x*1.34,.326,-side*.021,.071,.084),(x*1.29,.43,-.018,.068,.082),(x*1.24,.45,-.023,.083,.094,.7),(x*1.23,.491,-.033,.074,.081),(x*1.21,.524,-.031,.07,.079)],28,.91,.011)

    finish('leather')
    x=x*1.42;z=-side*.048
    block(foot,'211c22',(x,.022,z-.045),(.073,.022,.134))
    rings(foot,boot,[(x,.036,z-.045,.071,.131),(x,.068,z-.045,.072,.132),(x,.091,z-.026,.07,.112),(x,.128,z,.065,.077),(x,.205,z,.068,.074)],14,.69)
    ring(foot,'291a1a',(x,.194,z),.068,.073,.016)
    ring(foot,leather,(x,.15,z),.066,.074,.01)
    block(foot,'c88d47',(x+.069*side,.15,z),(.004,.01,.014))
    for k in range(4):
        for sign in (-1,1):
            egg(foot,'b78b48',(x+.04*sign,.096+.013*k,z-.122+k*.02),(.006,.005,.006),9,5)
            cord(foot,'38231e',[(x+.04*sign,.097+.013*k,z-.122+k*.02),(x-.04*sign,.110+.013*k,z-.102+k*.02)],.0028,6)
        cord(foot,seam,[(x-.039,.096+k*.013,z-.122+k*.02),(x,.103+k*.013,z-.117+k*.02),(x+.039,.096+k*.013,z-.122+k*.02)],.004)

# Keep one armature and one editable skin. The GLB groups triangles by finish.
for part in ('shell','portrait','satchel','silk','journal'):
    file=root/'source'/(part+'.py')
    exec(compile(file.read_text(encoding='utf-8-sig'),str(file),'exec'),globals())
# Armature and vertex colours are real, editable Blender data.
rig=bpy.data.armatures.new('Traveller armature')
skeleton=bpy.data.objects.new('Wanderer',rig);scene.collection.objects.link(skeleton)
bpy.context.view_layer.objects.active=skeleton
bpy.ops.object.mode_set(mode='EDIT')
for name,(pos,parent) in bones.items():
    b=rig.edit_bones.new(name); b.head=xyz(pos);b.tail=xyz(pos+V((0,.081,0)))
    if parent:b.parent=rig.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
mesh=bpy.data.meshes.new('Handcrafted cloth and leather')
mesh.from_pydata(verts,[],faces);mesh.update()
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
for d,c in zip(attr.data,colors):d.color=c
for f in mesh.polygons:f.use_smooth=True
obj=bpy.data.objects.new('Traveller',mesh);scene.collection.objects.link(obj);obj.parent=skeleton
# Bake local contact shading with short rays in the bind pose. Dynamic shadows
# come from the sun in the live shot. Skip loose book pages and facial skin.
from mathutils.bvhtree import BVHTree
tree=BVHTree.FromPolygons(verts,faces)
for vert in mesh.vertices:
    i=vert.index; kind=surface[i]
    if kind not in ['cloth','leather','hair','scarf','seam']:continue
    n=vert.normal
    if n.length<.1:continue
    axis=n.orthogonal().normalized()
    other=n.cross(axis)
    origin=vert.co+n*.001
    occlusion=0
    for j in range(10):
        a=j*2.39996
        d=(n+(.45+j*.15)*(axis*cos(a)+other*sin(a))).normalized()
        dist=tree.ray_cast(origin,d,.062)[3]
        if dist is not None:occlusion+=max(0,1-dist/.062)
    mul=max(.43,1-.061*occlusion)
    attr.data[i].color=tuple(x*mul for x in colors[i][:3])+(1.,)
names=list(dict.fromkeys(surface))
for name in names:
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    nt=mat.node_tree;bsdf=nt.nodes.get('Principled BSDF')
    paint=nt.nodes.new('ShaderNodeVertexColor');paint.layer_name='Color'
    nt.links.new(paint.outputs[0],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value={'brass':.34,'hair':.47,'leather':.51,'skin':.62}.get(name,.84)
    bsdf.inputs['Metallic'].default_value=.85 if name=='brass' else 0
    obj.data.materials.append(mat)
tex=mesh.uv_layers.new(name='Surface')
for f in mesh.polygons:
    material=surface[f.vertices[0]]
    f.material_index=names.index(material)
    # Bind-space UVs prevent the weave and hide grain sliding during motion.
    for li in f.loop_indices:
        i=mesh.loops[li].vertex_index
        x,z,y=verts[i]
        tex.data[li].uv=uv_custom.get(i,((x-z*.63)*6,(y+z*.59)*6))
for name in bones:obj.vertex_groups.new(name=name)
for i,grp in enumerate(groups):
    for name,weight in grp.items():
        if weight>0:obj.vertex_groups[name].add([i],weight,'REPLACE')
obj.modifiers.new('Traveller skin','ARMATURE').object=skeleton
rig.display_type='OCTAHEDRAL'
def key(name,q,frame,loc=None):
    b=skeleton.pose.bones[name]
    b.rotation_mode='QUATERNION'
    b.rotation_quaternion=q
    b.keyframe_insert(data_path='rotation_quaternion',frame=frame)
    if loc is not None:
        b.location=loc
        b.keyframe_insert(data_path='location',frame=frame)
def arm_ik(side,target,f,orientation,weight):
    name='R' if side>0 else 'L'
    origin=bones['UpperArm'+name][0]
    reach=target-origin;length=min(.570,max(.05,reach.length))
    axis=reach.normalized()
    pole=V((.44*side,-.85,.67))
    normal=(pole-axis*axis.dot(pole)).normalized()
    along=(length*length+.301**2-.27**2)/(2*length)
    elbow=origin+axis*along+normal*sqrt(max(0,.301**2-along*along))
    upper=direction(origin,elbow);lower=direction(elbow,target)
    key('UpperArm'+name,upper,f);key('Forearm'+name,upper.inverted()@lower,f)
    key('Hand'+name,quat(.07,side*.12,0).slerp(lower.inverted()@orientation,weight),f)
for f in range(1,122,3):
    p=(f-1)/120
    up=ease((p-.21)/.56);opening=ease((p-.48)/.42);read=ease((p-.42)/.43)
    key('Hips',quat(0,-.068*up,.014*sin(pi*p)),f)
    key('Spine',quat(-.073*read,-.138*up,-.026*sin(p*pi)),f)
    key('Neck',quat(.08*sin(p*2*pi)-.025*read,-.05,0),f)
    key('Head',quat(.082+.072*sin(p*2*pi)+.16*read,-.24-.12*up,.032*sin(2*pi*p)),f)
    key('Fringe',quat(.08*sin(p*4*pi),.07*sin(p*4*pi),.03*cos(p*4*pi)),f)
    key('Satchel',quat(.047*up,0,-.042*sin(pi*p)),f)
    lift=V((.309*(1-up),.993+.347*up,-.128-.333*up-.068*sin(pi*up)))
    angle=quat(.43*up,0,-1.49*(1-up))
    key('Journal',angle,f,lift-spine)
    key('Cover',quat(0,0,-3.06+2.95*opening),f)
    page_ease=ease((p-.68)/.305)
    key('Leaf',quat(0,0,.054+2.929*page_ease),f)
    key('PaperEdge',quat(0,0,-.59*sin(pi*page_ease)),f)
    right=lift+angle@V((.149,-.062,.123))
    grip=ease((p-.24)/.58)
    left=V((-.267,.847,-.058)).lerp(lift+angle@V((-.152,-.062,.123)),grip)
    arm_ik(1,right,f,angle@quat(pi/2,0,.05),1.);arm_ik(-1,left,f,angle@quat(pi/2,0,-.05),grip)
    for side in [-1,1]:
        name='R' if side>0 else 'L'
        roll=.021*sin(pi*p)*side
        key('Thigh'+name,quat(roll,0,-.008*sin(p*pi)),f)
        key('Shin'+name,quat(-2*roll,0,.014*sin(p*pi)),f)
        key('Boot'+name,quat(roll,.17*(-side),0),f)
    for k in range(2):
        prev=Q()
        for j in range(16):
            u=j/15;phase=2*pi*p-7.7*u-1.08*k
            q=quat(.42*sin(phase+.3),.13*cos(phase)+.62*read,.28*sin(phase)+.116*cos(phase*2))
            key(('Silk' if not k else 'Tail')+str(j).zfill(2),prev.inverted()@q,f)
            prev=q
skeleton.animation_data.action.name='Look to the sky and unfold the journal'
for f,name in [(1,'The lookout'),(28,'Catch the light'),(61,'Lift'),(90,'Open'),(121,'Read')]:
    scene.timeline_markers.new(name,frame=f)
scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);skeleton.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'site'/'traveller.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=True,export_frame_step=3,export_force_sampling=True,export_cameras=False,export_lights=False)
# Authoring camera and sunset key for Blender playback.
cam=bpy.data.cameras.new('Sky Ocean lens');camera=bpy.data.objects.new('Dolly',cam);scene.collection.objects.link(camera);scene.camera=camera
for f,dist,yaw,height,aim in [(1,6.7,.45,1.44,1.03),(36,4.9,.54,1.48,1.06),(80,3.,.93,1.59,1.21),(121,1.47,1.04,1.91,1.39)]:
    camera.location=xyz((dist*sin(yaw),height,dist*cos(yaw)))
    camera.rotation_euler=(V(xyz((0,aim,-.14)))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.keyframe_insert(data_path='location',frame=f);camera.keyframe_insert(data_path='rotation_euler',frame=f)
for name,loc,power,tint in [('Setting sun',(3,4,-3),650,(1,.61,.24)),('Open sky',(-3,5,3),420,(.55,.72,1))]:
    lamp=bpy.data.lights.new(name,'AREA');lamp.energy=power;lamp.size=3;lamp.color=tint
    fixture=bpy.data.objects.new(name,lamp);scene.collection.objects.link(fixture);fixture.location=xyz(loc);fixture.rotation_euler=(V((0,0,1))-fixture.location).to_track_quat('-Z','Y').to_euler()
scene.frame_set(1)
scene.world=bpy.data.worlds.new('Indigo');scene.world.color=(.06,.12,.26)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source'/'Traveller.blend'))
print('BUILT',len(verts),'vertices',len(bones),'bones',len(mesh.polygons),'faces')
