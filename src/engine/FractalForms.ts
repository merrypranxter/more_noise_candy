import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isoSurface,type Field } from './ImplicitSurface';
import type { FormName } from '../state/params';

const NAMES=['Mandelbulb Organ','Quaternion Julia Cocoon','Velvet Menger Relic','Sierpinski Coral','Recursive Pearl Bloom'] as const;
type FractalName=typeof NAMES[number];
export function isFractalForm(name:FormName):name is FractalName{
 return (NAMES as readonly string[]).includes(name);
}
const TAU=2*Math.PI;
function smoothMax(a:number,b:number,k:number):number{
 const h=Math.max(k-Math.abs(a-b),0)/k;
 return Math.max(a,b)+.25*k*h*h;
}
function smoothMin(a:number,b:number,k:number):number{return -smoothMax(-a,-b,k);}

// Exterior distance estimator with a small positive dilation, keeping the bounded
// non-escaping set inside the surface. Fixed iteration count; no frame-dependent state.
export const bulbField:Field=(px,py,pz)=>{
 const x0=px*.92,y0=py*.92,z0=pz*.92;
 let x=x0,y=y0,z=z0,dr=1,r=0;
 const power=8;
 for(let i=0;i<9;i++){
  r=Math.hypot(x,y,z);
  if(r>3.0)return Math.max(0,.5*Math.log(r)*r/dr)-.038;
  if(r<1e-9){x=x0;y=y0;z=z0;continue;}
  const theta=Math.acos(Math.max(-1,Math.min(1,z/r)))*power;
  const phi=Math.atan2(y,x)*power;
  dr=power*Math.pow(r,power-1)*dr+1;
  const zr=Math.pow(r,power),st=Math.sin(theta);
  x=zr*st*Math.cos(phi)+x0;y=zr*st*Math.sin(phi)+y0;z=zr*Math.cos(theta)+z0;
 }
 r=Math.hypot(x,y,z);
 return r>3?Math.max(0,.5*Math.log(r)*r/dr)-.038:-.038;
};

// A three-dimensional slice of a quaternion Julia set, q -> q²+c.
// The scalar coordinate is w, and c is fixed for a repeatable specimen.
export const juliaField:Field=(x0,y0,z0)=>{
 let x=x0*.88,y=y0*.88,z=z0*.88,w=.12,dr=1,r=0;
 for(let i=0;i<12;i++){
  r=Math.hypot(x,y,z,w);
  if(r>3.5)return Math.max(0,.5*r*Math.log(r)/Math.max(dr,1e-10))-.045;
  dr=Math.max(2*r*dr,1e-10);
  const nw=w*w-x*x-y*y-z*z-.20;
  x=2*w*x+.72;y=2*w*y+.15;z=2*w*z+.07;w=nw;
 }
 r=Math.hypot(x,y,z,w);
 return r>3.5?Math.max(0,.5*r*Math.log(r)/Math.max(dr,1e-10))-.045:-.045;
};
function roundBox(x:number,y:number,z:number,b:number,r:number){
 const a=Math.abs(x)-b,c=Math.abs(y)-b,d=Math.abs(z)-b;
 return Math.hypot(Math.max(a,0),Math.max(c,0),Math.max(d,0))+Math.min(Math.max(a,c,d),0)-r;
}
export const mengerField:Field=(x,y,z)=>{
 // Two recursive scales of the Menger cross-cut, softened at the intersections.
 let d=roundBox(x,y,z,1.28,.085),scale=1;
 const period=2.72;
 const wrap=(v:number)=>v-period*Math.floor((v+period/2)/period);
 for(let i=0;i<2;i++){
  const a=Math.abs(wrap(x*scale)),b=Math.abs(wrap(y*scale)),c=Math.abs(wrap(z*scale));
  const w=period/6;
  const cross=Math.min(Math.max(a-w,b-w),Math.max(b-w,c-w),Math.max(c-w,a-w))/scale;
  d=smoothMax(d,-cross,.085/scale);scale*=3;
 }
 // Bounded domain warp makes the recursive cube less mechanically rigid.
 return d;
};

type Ball={x:number;y:number;z:number;r:number};
// Recursive tetrahedral vertex packing. Use smooth unions of the terminal
// spheres for the look of rounded coral instead of sharp tetrahedra.
function tetraBalls():Ball[]{
 const verts=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]];
 const balls:Ball[]=[];
 function grow(x:number,y:number,z:number,r:number,depth:number){
  if(depth===0){balls.push({x,y,z,r:r*.91});return;}
  for(const v of verts){
   const s=r*.48/Math.sqrt(3);
   grow(x+v[0]*s,y+v[1]*s,z+v[2]*s,r*.52,depth-1);
  }
 }
 grow(0,0,0,1.48,3);return balls;
}
function coralField():Field{
 const balls=tetraBalls();
 return (x,y,z)=>{
  let d=10;
  for(const b of balls){
   // Cheap bounding rejection avoids square roots for distant terminal balls.
   if(Math.abs(x-b.x)-b.r>d+.035||Math.abs(y-b.y)-b.r>d+.035||Math.abs(z-b.z)-b.r>d+.035)continue;
   d=smoothMin(d,Math.hypot(x-b.x,y-b.y,z-b.z)-b.r,.035);
  }
  return d;
 };
}
// Recursive sphere buds with successive generations rotated by the golden angle.
// Bake each branch into common object coordinates so the existing vertex shader
// deforms the entire organism coherently rather than each pearl independently.
function pearls():T.BufferGeometry{
 const pieces:T.BufferGeometry[]=[];
 const golden=Math.PI*(3-Math.sqrt(5));
 function bud(center:T.Vector3,axis:T.Vector3,r:number,depth:number,phase:number){
  const g=new T.SphereGeometry(r,depth===3?32:16,depth===3?24:12);
  g.translate(center.x,center.y,center.z);pieces.push(g);
  if(depth===0)return;
  const ref=Math.abs(axis.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
  const u=new T.Vector3().crossVectors(axis,ref).normalize(),v=new T.Vector3().crossVectors(axis,u).normalize();
  const count=depth===3?7:3,ratio=depth===3?.49:.46;
  for(let i=0;i<count;i++){
   const a=phase+i*golden;
   const inclination=depth===3?.99:1.04;
   const dir=axis.clone().multiplyScalar(Math.cos(inclination)).addScaledVector(u,Math.sin(inclination)*Math.cos(a)).addScaledVector(v,Math.sin(inclination)*Math.sin(a)).normalize();
   const childR=r*ratio;
   bud(center.clone().addScaledVector(dir,r+childR*.62),dir,childR,depth-1,a+TAU*.14);
  }
 }
 bud(new T.Vector3(),new T.Vector3(0,1,0),.66,3,.2);
 const merged=mergeGeometries(pieces,false);
 pieces.forEach(g=>g.dispose());
 if(!merged)throw new Error('Unable to merge recursive pearl geometry.');
 merged.computeBoundingSphere();return merged;
}
function normalize(g:T.BufferGeometry):T.BufferGeometry{
 g.computeBoundingBox();
 const box=g.boundingBox;
 if(!box||box.isEmpty()){g.dispose();throw new Error('Fractal produced no surface.');}
 const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const length=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(length)||length<=0){g.dispose();throw new Error('Invalid fractal bounds.');}
 const scale=3/length;
 g.translate(-center.x,-center.y,-center.z);g.scale(scale,scale,scale);g.computeBoundingSphere();return g;
}
export function createFractalForm(name:FractalName,material:T.ShaderMaterial):T.Group{
 let g:T.BufferGeometry;
 switch(name){
  case 'Mandelbulb Organ':g=isoSurface(bulbField,48,1.75);break;
  case 'Quaternion Julia Cocoon':g=isoSurface(juliaField,48,1.85);break;
  case 'Velvet Menger Relic':g=isoSurface(mengerField,48,1.65);break;
  case 'Sierpinski Coral':g=isoSurface(coralField(),46,1.65);break;
  case 'Recursive Pearl Bloom':g=pearls();break;
 }
 const group=new T.Group();group.add(new T.Mesh(normalize(g),material));return group;
}
