import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FormName } from '../state/params';
import { createArchiveForm,isArchiveForm } from './ArchiveForms';
import { createTopologyForm,isTopologyForm } from './TopologyForms';
import { createFractalForm,isFractalForm } from './FractalForms';
import { createBioForm,isBioForm } from './BioForms';
import { createHybridForm,isHybridForm } from './HybridForms';
const TAU=Math.PI*2;
type Point=(u:number,v:number)=>T.Vector3;
function closedSurface(point:Point,nu=192,nv=48):T.BufferGeometry {
 const vertices:number[]=[], indices:number[]=[];
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const p=point(i/nu*TAU,j/nv*TAU);vertices.push(p.x,p.y,p.z);
  const a=i*nv+j,b=((i+1)%nu)*nv+j,c=((i+1)%nu)*nv+(j+1)%nv,d=i*nv+(j+1)%nv;
  indices.push(a,d,b,b,d,c);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);
 g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function ribbon():T.BufferGeometry {
 return closedSurface((u,v)=>{
  const radial=new T.Vector3(Math.cos(u),0,Math.sin(u));
  const up=new T.Vector3(0,1,0);
  const spin=2*u+.28*Math.sin(3*u);
  const a=radial.clone().multiplyScalar(Math.cos(spin)).addScaledVector(up,Math.sin(spin));
  const b=radial.clone().multiplyScalar(-Math.sin(spin)).addScaledVector(up,Math.cos(spin));
  const p=radial.multiplyScalar(1.27+.08*Math.cos(3*u));p.y=.17*Math.sin(3*u);
  return p.addScaledVector(a,.47*Math.cos(v)).addScaledVector(b,.22*Math.sin(v));
 });
}
class Knot extends T.Curve<T.Vector3>{
 constructor(){super();}
 getPoint(t:number,target=new T.Vector3()):T.Vector3{
  const a=t*TAU;return target.set(1.08*Math.sin(2*a+.5),1.06*Math.sin(3*a),.86*Math.cos(5*a+.6));
 }
}
function knot():T.BufferGeometry {return new T.TubeGeometry(new Knot(),320,.235,24,true);}
function cluster():T.BufferGeometry {
 const ico=new T.IcosahedronGeometry(1,32);
 ico.deleteAttribute('normal');ico.deleteAttribute('uv');
 const g=mergeVertices(ico);ico.dispose();
 const p=g.getAttribute('position');
 const axes=[new T.Vector3(1,.5,.4),new T.Vector3(-.7,1,-.4),new T.Vector3(-.7,-.4,1),new T.Vector3(.2,-1,-.8),new T.Vector3(.7,.3,-1)].map(v=>v.normalize());
 const n=new T.Vector3();
 for(let i=0;i<p.count;i++){
  n.fromBufferAttribute(p,i).normalize();
  let radius=.89;for(const a of axes)radius+=.72*Math.exp((n.dot(a)-1)*10);
  n.multiplyScalar(radius);p.setXYZ(i,n.x,n.y,n.z);
 }
 g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function spoke():T.BufferGeometry{
 const g=new T.CapsuleGeometry(.235,1.02,12,20);
 const p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),t=(y+.745)/1.49;
  const taper=1.12-.55*t;
  p.setXYZ(i,p.getX(i)*taper,y,p.getZ(i)*taper);
 }
 g.computeVertexNormals();return g;
}
export function createForm(name:FormName,material:T.ShaderMaterial,hybridSeed=0,hybridStrength=.5):T.Group{
 if(isHybridForm(name))return createHybridForm(name,material,hybridSeed,hybridStrength);
 if(isArchiveForm(name))return createArchiveForm(name,material);
 if(isTopologyForm(name))return createTopologyForm(name,material);
 if(isFractalForm(name))return createFractalForm(name,material);
 if(isBioForm(name))return createBioForm(name,material);
 const group=new T.Group();
 if(name==='Radial Sunburst'){
  const geometry=spoke(),up=new T.Vector3(0,1,0),n=21;
  group.add(new T.Mesh(new T.SphereGeometry(.65,48,32),material));
  for(let i=0;i<n;i++){
   const y=1-2*(i+.5)/n,phi=i*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt(1-y*y);
   const dir=new T.Vector3(r*Math.cos(phi),y,r*Math.sin(phi));
   const mesh=new T.Mesh(geometry,material);
   mesh.position.copy(dir).multiplyScalar(.86);mesh.quaternion.setFromUnitVectors(up,dir);group.add(mesh);
  }
 } else {
  const g=name==='Twisted Torus Ribbon'?ribbon():name==='Sculpted Lissajous Knot'?knot():cluster();
  group.add(new T.Mesh(g,material));
 }
 return group;
}
export function disposeForm(group:T.Group):void{
 const geometries=new Set<T.BufferGeometry>();
 group.traverse(o=>{if(o instanceof T.Mesh)geometries.add(o.geometry);});
 geometries.forEach(g=>g.dispose());group.clear();
}
