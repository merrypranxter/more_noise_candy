import * as T from 'three';
import { mergeGeometries,mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { isoSurface,type Field } from './ImplicitSurface';
import type { FormName } from '../state/params';

const NAMES=['Silica Diatom','Radiolarian Exoskeleton','Voronoi Cellarium','Phyllotactic Carapace','Xenovascular Tree','Coccolith Rosette'] as const;
type BioName=typeof NAMES[number];
export function isBioForm(name:FormName):name is BioName{
 return (NAMES as readonly string[]).includes(name);
}
const TAU=Math.PI*2,GOLDEN=Math.PI*(3-Math.sqrt(5));
const UP=new T.Vector3(0,1,0);
function smoothMax(a:number,b:number,k:number):number{
 const h=Math.max(k-Math.abs(a-b),0)/k;
 return Math.max(a,b)+.25*k*h*h;
}
function sphereDirection(i:number,count:number):T.Vector3{
 const y=1-2*(i+.5)/count,r=Math.sqrt(Math.max(0,1-y*y)),a=i*GOLDEN;
 return new T.Vector3(r*Math.cos(a),y,r*Math.sin(a));
}
// An elongated, hollow silica valve with staggered rows of through-pores.
// Coordinates are 3D; the perforations are actual geometric holes, not a texture.
export const diatomField:Field=(x,y,z)=>{
 const shell=Math.hypot(x/.84,y/1.42,z/.32)-1;
 let d=shell*.32;
 const cavity=Math.hypot(x/.67,y/1.22,z/.17)-1;
 d=smoothMax(d,-cavity*.17,.035);
 const pitch=.285;
 const row=Math.round(y/pitch),ly=y-row*pitch;
 const shift=(Math.abs(row)%2)*pitch*.5;
 const xx=x-shift,lx=xx-Math.round(xx/pitch)*pitch;
 const pore=Math.hypot(lx,ly)-.083;
 // Keep a thick central raphe and continuous outer rim.
 const mask=Math.max(.13-Math.abs(x),Math.hypot(x/.66,y/1.18)-1);
 const cut=Math.max(pore,mask*.22);
 return smoothMax(d,-cut,.028);
};
// True 3D Voronoi triple-junction skeleton: small gap between nearest and third
// nearest seeds defines a strut around the edges shared by adjacent cells.
export function cellariumField():Field{
 const sites:T.Vector3[]=[];
 for(let i=0;i<29;i++){
  const r=1.55*Math.cbrt((i+.65)/29);
  sites.push(sphereDirection(i,29).multiplyScalar(r));
 }
 sites.push(new T.Vector3(.03,-.12,.11));
 return (x,y,z)=>{
  let a=Infinity,b=Infinity,c=Infinity;
  for(const s of sites){
   const d=(x-s.x)**2+(y-s.y)**2+(z-s.z)**2;
   if(d<a){c=b;b=a;a=d;}else if(d<b){c=b;b=d;}else if(d<c)c=d;
  }
  const skeleton=Math.sqrt(c)-Math.sqrt(a)-.20;
  const envelope=Math.hypot(x,y*.92,z*1.06)-1.41;
  return smoothMax(skeleton,envelope,.10);
 };
}
function ball(parts:T.BufferGeometry[],p:T.Vector3,r:number,segments=10){
 const g=new T.SphereGeometry(r,segments,Math.max(6,Math.floor(segments*.65)));
 g.translate(p.x,p.y,p.z);parts.push(g);
}
function strut(parts:T.BufferGeometry[],a:T.Vector3,b:T.Vector3,ra:number,rb:number,sides=9){
 const delta=b.clone().sub(a),len=delta.length();if(len<1e-6)return;
 const q=new T.Quaternion().setFromUnitVectors(UP,delta.divideScalar(len));
 const g=new T.CylinderGeometry(rb,ra,len,sides,1,false);
 g.applyQuaternion(q);const c=a.clone().add(b).multiplyScalar(.5);g.translate(c.x,c.y,c.z);parts.push(g);
}
function merge(parts:T.BufferGeometry[]):T.BufferGeometry{
 // All construction primitives carry position, normal and UV. The renderer
 // ignores UVs. Merge to minimize draw calls without welding separate surfaces.
 const g=mergeGeometries(parts,false);parts.forEach(x=>x.dispose());
 if(!g)throw new Error('Unable to merge biological sculpture.');
 return g;
}
function radiolarian():T.BufferGeometry{
 const raw=new T.IcosahedronGeometry(1,2);
 raw.deleteAttribute('uv');raw.deleteAttribute('normal');
 const ico=mergeVertices(raw,1e-5);raw.dispose();
 const p=ico.getAttribute('position'),index=ico.getIndex();
 if(!index){ico.dispose();throw new Error('Radiolarian lattice has no triangle indices.');}
 const vertices=Array.from({length:p.count},(_,i)=>{
  const v=new T.Vector3().fromBufferAttribute(p,i).normalize();
  return v.multiplyScalar(1.04+.10*Math.sin(v.x*5)*Math.cos(v.y*4)*Math.sin(v.z*4));
 });
 const edges=new Set<string>(),parts:T.BufferGeometry[]=[];
 for(let i=0;i<index.count;i+=3){
  const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];
  for(let j=0;j<3;j++){
   const a=Math.min(ids[j],ids[(j+1)%3]),b=Math.max(ids[j],ids[(j+1)%3]),key=a+':'+b;
   if(edges.has(key))continue;edges.add(key);strut(parts,vertices[a],vertices[b],.048,.048,8);
  }
 }
 for(const v of vertices)ball(parts,v,.057,8);
 ico.dispose();
 // Twelve long radial spines follow the parent icosahedron axes.
 const axesRaw=new T.IcosahedronGeometry(1,0);
 axesRaw.deleteAttribute('normal');axesRaw.deleteAttribute('uv');
 const axes=mergeVertices(axesRaw,1e-5);axesRaw.dispose();
 const ap=axes.getAttribute('position');
 for(let i=0;i<ap.count;i++){
  const dir=new T.Vector3().fromBufferAttribute(ap,i).normalize();
  let root=vertices[0],best=-Infinity;
  for(const v of vertices){const score=v.clone().normalize().dot(dir);if(score>best){best=score;root=v;}}
  const tip=dir.clone().multiplyScalar(1.64+.12*Math.sin(i*2.4));
  const mid=root.clone().lerp(tip,.44);
  strut(parts,root,mid,.105,.072,10);strut(parts,mid,tip,.072,.009,10);ball(parts,mid,.073,10);
 }
 axes.dispose();return merge(parts);
}
function carapace():T.BufferGeometry{
 const parts:T.BufferGeometry[]=[];
 // A small internal body remains visible through gaps between the scales.
 const core=new T.SphereGeometry(1,40,28);core.scale(.75,1.03,.75);parts.push(core);
 for(let i=0;i<105;i++){
  const n=sphereDirection(i,105);
  const center=new T.Vector3(n.x*.88,n.y*1.15,n.z*.88);
  const normal=new T.Vector3(n.x/.88,n.y/1.15,n.z/.88).normalize();
  const q=new T.Quaternion().setFromUnitVectors(UP,normal);
  const g=new T.SphereGeometry(1,14,10);
  g.scale(.19,.092,.275);
  g.rotateY(i*GOLDEN);g.rotateX(.28);g.applyQuaternion(q);
  g.translate(center.x,center.y,center.z);parts.push(g);
 }
 return merge(parts);
}
function vascular():T.BufferGeometry{
 const parts:T.BufferGeometry[]=[];
 const root=new T.Vector3(0,-1.26,0);
 // Each branch is a gently curved, tapered, baked tube assembled from
 // consecutive overlapping struts; junction spheres prevent visible cracks.
 function branch(start:T.Vector3,dir:T.Vector3,length:number,r:number,depth:number,phase:number){
  const axis=dir.clone().normalize(),ref=Math.abs(axis.y)>.85?new T.Vector3(1,0,0):UP;
  const u=new T.Vector3().crossVectors(axis,ref).normalize(),v=new T.Vector3().crossVectors(axis,u).normalize();
  const bend=u.clone().multiplyScalar(Math.cos(phase)).addScaledVector(v,Math.sin(phase));
  const n=7;let prev=start.clone();
  for(let j=1;j<=n;j++){
   const t=j/n;
   const next=start.clone().addScaledVector(axis,length*t).addScaledVector(bend,.23*length*Math.sin(t*Math.PI*.8));
   const ra=r*(1-.53*(j-1)/n),rb=r*(1-.53*t);
   strut(parts,prev,next,ra,rb,9);ball(parts,next,rb,9);prev=next;
  }
  if(depth===0)return;
  for(let i=0;i<3;i++){
   const a=phase+i*TAU/3+.4;
   const nextDir=axis.clone().multiplyScalar(.65).addScaledVector(u,.78*Math.cos(a)).addScaledVector(v,.78*Math.sin(a)).normalize();
   branch(prev,nextDir,length*.63,r*.54,depth-1,a+GOLDEN);
  }
 }
 ball(parts,root,.145,14);
 branch(root,new T.Vector3(.12,1,.04),1.06,.145,3,.3);
 for(let i=0;i<4;i++){
  const a=i*TAU/4;
  const p=root.clone().add(new T.Vector3(.02,.44,0));
  const d=new T.Vector3(.8*Math.cos(a),.55,.8*Math.sin(a)).normalize();
  branch(p,d,.76,.078,1,a+.7);
 }
 return merge(parts);
}
function coccolith():T.BufferGeometry{
 const parts:T.BufferGeometry[]=[];
 const core=new T.SphereGeometry(.83,40,28);parts.push(core);
 for(let i=0;i<32;i++){
  const normal=sphereDirection(i,32),center=normal.clone().multiplyScalar(.94);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),normal);
  // An oval perforated calcite plate: two concentric rings connected by ribs.
  for(const [r,thickness] of [[.236,.045],[.126,.035]]){
   const ring=new T.TorusGeometry(r,thickness,10,36);
   ring.scale(1.12,.9,1);ring.applyQuaternion(q);ring.translate(center.x,center.y,center.z);parts.push(ring);
  }
  for(let j=0;j<8;j++){
   const a=TAU*j/8+i*.35;
   const point=(r:number,z:number)=>new T.Vector3(1.12*r*Math.cos(a),.9*r*Math.sin(a),z).applyQuaternion(q).add(center);
   strut(parts,point(.125,.008),point(.236,.025),.027,.032,8);
  }
 }
 return merge(parts);
}
function normalize(g:T.BufferGeometry):T.BufferGeometry{
 g.computeBoundingBox();const box=g.boundingBox;
 if(!box||box.isEmpty()){g.dispose();throw new Error('Biological sculpture produced no surface.');}
 const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),length=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(length)||length<=0){g.dispose();throw new Error('Invalid biological sculpture bounds.');}
 g.translate(-center.x,-center.y,-center.z);const scale=3/length;g.scale(scale,scale,scale);g.computeBoundingSphere();return g;
}
export function createBioForm(name:BioName,material:T.ShaderMaterial):T.Group{
 let g:T.BufferGeometry;
 switch(name){
  case 'Silica Diatom':g=isoSurface(diatomField,60,1.55);break;
  case 'Radiolarian Exoskeleton':g=radiolarian();break;
  case 'Voronoi Cellarium':g=isoSurface(cellariumField(),46,1.7);break;
  case 'Phyllotactic Carapace':g=carapace();break;
  case 'Xenovascular Tree':g=vascular();break;
  case 'Coccolith Rosette':g=coccolith();break;
 }
 const group=new T.Group();group.add(new T.Mesh(normalize(g),material));return group;
}
