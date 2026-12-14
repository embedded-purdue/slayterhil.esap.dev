"""Build a self-contained glTF binary with original portrait textures."""
import json, math, struct
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
blob=bytearray();views=[];accessors=[];meshes=[];nodes=[]
def data(raw,target=None):
 while len(blob)%4:blob.append(0)
 v={'buffer':0,'byteOffset':len(blob),'byteLength':len(raw)}
 if target:v['target']=target
 views.append(v);blob.extend(raw);return len(views)-1
def acc(a,kind):
 a=np.array(a,dtype='<f4');v=data(a.tobytes(),34962);d={'bufferView':v,'componentType':5126,'count':len(a),'type':kind}
 if kind=='VEC3':d.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
 accessors.append(d);return len(accessors)-1
materials=[]
for name,col,metal,rough in [('Graphite',[.065,.085,.095,1],.75,.3),('Titanium',[.32,.4,.42,1],.8,.26),('Ivory',[.8,.83,.7,1],.3,.4),('Lens',[.05,.25,.29,1],.7,.15),('Rotor',[.10,.14,.15,1],.45,.4)]:
 materials.append({'name':name,'pbrMetallicRoughness':{'baseColorFactor':col,'metallicFactor':metal,'roughnessFactor':rough}})
images=[]
for file in ['1736520743546.jpg','1770273234479.jpg']:
 images.append({'name':file,'bufferView':data((ROOT/file).read_bytes()),'mimeType':'image/jpeg'})
 materials.append({'name':'Portrait '+file,'doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':len(images)-1},'metallicFactor':0,'roughnessFactor':.9}})
def mesh(name,verts,normals,mat,uv=None):
 attrs={'POSITION':acc(verts,'VEC3'),'NORMAL':acc(normals,'VEC3')}
 if uv is not None:attrs['TEXCOORD_0']=acc(uv,'VEC2')
 meshes.append({'name':name,'primitives':[{'attributes':attrs,'material':mat}]});nodes.append({'name':name,'mesh':len(meshes)-1})
def box(name,c,s,mat,angle=0):
 c=np.array(c);s=np.array(s)/2;co,si=math.cos(angle),math.sin(angle);R=np.array([[co,0,si],[0,1,0],[-si,0,co]])
 v=[];n=[]
 for axis,sgn in [(0,1),(0,-1),(1,1),(1,-1),(2,1),(2,-1)]:
  other=[a for a in range(3) if a!=axis];corn=[]
  for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
   p=np.zeros(3);p[axis]=sgn;p[other[0]]=a;p[other[1]]=b;corn.append(c+R@(p*s))
  norm=np.zeros(3);norm[axis]=sgn;norm=R@norm
  order=[0,1,2,0,2,3]
  if np.dot(np.cross(corn[1]-corn[0],corn[2]-corn[0]),norm)<0:order=[0,2,1,0,3,2]
  for i in order:v.append(corn[i]);n.append(norm)
 mesh(name,v,n,mat)
def cylinder(name,c,r,h,mat,segments=40):
 v=[];n=[];c=np.array(c)
 for i in range(segments):
  a,b=i*2*math.pi/segments,(i+1)*2*math.pi/segments
  p=[np.array([r*math.cos(t),y,r*math.sin(t)])+c for t,y in [(a,-h/2),(b,-h/2),(b,h/2),(a,h/2)]]
  for j in [0,1,2,0,2,3]:v.append(p[j]);n.append([math.cos(a if j in [0,3] else b),0,math.sin(a if j in [0,3] else b)])
  for y,sgn,order in [(h/2,1,[3,2]),(-h/2,-1,[1,0])]:
   for p1 in [c+np.array([0,y,0]),p[order[0]],p[order[1]]]:v.append(p1);n.append([0,sgn,0])
 mesh(name,v,n,mat)
box('Main flight chassis',(0,0,0),(1.05,.3,1.3),0)
box('Top avionics cover',(0,.19,0),(.86,.1,1.05),1)
for x in [-1,1]:
 for z in [-1,1]:
  angle=math.atan2(x,z)
  box('Carbon boom',(x*.72,.02,z*.72),(.16,.13,1.8),0,angle)
  cylinder('Brushless motor',(x*1.3,.15,z*1.3),.18,.25,1)
  cylinder('Rotor hub',(x*1.3,.32,z*1.3),.085,.13,2)
  box('Propeller',(x*1.3,.36,z*1.3),(1.42,.027,.105),4,x*z*.43)
  box('Landing strut',(x*.43,-.43,z*.45),(.065,.65,.065),1)
for x in [-.43,.43]:box('Landing skid',(x,-.75,0),(.10,.08,1.7),0)
# Head is a raised, framed portrait pod: the two supplied photos on opposite faces.
cylinder('Head mounting gimbal',(0,.36,0),.15,.28,1)
box('Portrait head housing',(0,.94,0),(.94,1.04,.32),0)
box('Head lower trim',(0,.44,0),(1.00,.065,.39),2)
for z,mat,flip in [(.166,5,False),(-.166,6,True)]:
 p=[[-.44,.46,z],[.44,.46,z],[.44,1.43,z],[-.44,1.43,z]];uv=[[0,1],[1,1],[1,0],[0,0]]
 if flip:uv=[[1,1],[0,1],[0,0],[1,0]]
 order=[0,1,2,0,2,3] if not flip else [0,2,1,0,3,2]
 mesh('Portrait front' if not flip else 'Portrait rear',[p[i] for i in order],[[0,0,1 if not flip else -1]]*6,mat,[uv[i] for i in order])
for x in [-.37,.37]:box('Navigation light',(x,.05,.66),(.12,.07,.035),2)
gltf={'asset':{'version':'2.0','generator':'slayterHIL procedural drone builder'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':materials,'textures':[{'source':0},{'source':1}],'images':images,'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':accessors}
j=json.dumps(gltf,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
out=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob
path=ROOT/'dist/models/portrait-drone.glb';path.write_bytes(out);print(f'{path}: {len(meshes)} meshes, {len(out):,} bytes, 2 embedded portraits')
