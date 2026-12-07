import * as T from 'three';
import { isoSurface,type Field } from './ImplicitSurface';
import { bulbField,juliaField,mengerField } from './FractalForms';
import { diatomField,cellariumField } from './BioForms';
import type { FormName } from '../state/params';

export const HYBRID_NAMES=['Mandelgyroid Organ','Silica Julia Chimera','Recursive Cellarium','Superformula Cytoskeleton','Mycelial Torus','Fractal Amniotic Shell'] as const;
type HybridName=typeof HYBRID_NAMES[number];
export function isHybridForm(name:FormName):name is HybridName{
 return (HYBRID_NAMES as readonly string[]).includes(name);
}
export type HybridOperation='union'|'intersection'|'subtract'|'blend';
export type FieldName='mandelbulb'|'julia'|'menger'|'diatom'|'cellarium'|'gyroid'|'superformula'|'torus'|'fractalShell';
export interface HybridRecipe{
 version:1; a:FieldName; b:FieldName; operation:HybridOperation;
 seed:number; strength:number; smoothness:number; warp:number;
}
type Preset=Omit<HybridRecipe,'version'|'seed'|'strength'>;
const PRESETS:Record<HybridName,Preset>={
 'Mandelgyroid Organ':{a:'mandelbulb',b:'gyroid',operation:'intersection',smoothness:.075,warp:.12},
 'Silica Julia Chimera':{a:'diatom',b:'julia',operation:'union',smoothness:.10,warp:.10},
 'Recursive Cellarium':{a:'menger',b:'cellarium',operation:'intersection',smoothness:.045,warp:.12},
 'Superformula Cytoskeleton':{a:'superformula',b:'cellarium',operation:'intersection',smoothness:.07,warp:.08},
 'Mycelial Torus':{a:'torus',b:'gyroid',operation:'intersection',smoothness:.10,warp:.23},
 'Fractal Amniotic Shell':{a:'fractalShell',b:'gyroid',operation:'subtract',smoothness:.035,warp:.11}
};
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
export function hybridRecipe(name:HybridName,seed=0,strength=.5):HybridRecipe{
 return {version:1,...PRESETS[name],seed:seed>>>0,strength:clamp(strength,0,1)};
}
function random(seed:number):()=>number{
 let s=seed>>>0;
 return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
function smoothMax(a:number,b:number,k:number):number{
 const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+.25*k*h*h;
}
function combine(a:number,b:number,op:HybridOperation,k:number,mix:number):number{
 switch(op){
  case 'union':return -smoothMax(-a,-b,k);
  case 'intersection':return smoothMax(a,b,k);
  case 'subtract':return smoothMax(a,-b,k);
  case 'blend':return a+(b-a)*mix;
 }
}
function superRadius(a:number,m:number,n1:number,n2:number):number{
 return Math.pow(Math.pow(Math.abs(Math.cos(m*a/4)),n2)+Math.pow(Math.abs(Math.sin(m*a/4)),n2),-1/n1);
}
function createField(name:FieldName,scaleGene:number):Field{
 switch(name){
  case 'mandelbulb':return bulbField;
  case 'julia':return juliaField;
  case 'menger':return mengerField;
  case 'diatom':return diatomField;
  case 'cellarium':return cellariumField();
  case 'gyroid':return (x,y,z)=>{
   const k=2.65*scaleGene;
   const g=Math.sin(x*k)*Math.cos(y*k)+Math.sin(y*k)*Math.cos(z*k)+Math.sin(z*k)*Math.cos(x*k);
   // The gyroid is unbounded until combined with the final specimen envelope.
   return (Math.abs(g)-.52)/k;
  };
  case 'superformula':return (x,y,z)=>{
   const r=Math.hypot(x,y,z);
   if(r<1e-9)return -1;
   const theta=Math.atan2(z,x),lat=Math.asin(clamp(y/r,-1,1)),polar=Math.cos(lat);
   const a=superRadius(theta,8,.85,2.5),b=superRadius(lat,6,1.2,2.8);
   const radius=1.13*b*(1+polar*polar*(a-1));
   return r-radius;
  };
  case 'torus':return (x,y,z)=>{
   const angle=Math.atan2(z,x),radius=.89+.13*Math.cos(3*angle);
   return Math.hypot(Math.hypot(x,z)-radius,y-.16*Math.sin(3*angle))-.46;
  };
  case 'fractalShell':return (x,y,z)=>{
   // Exterior distance estimator is flattened inside the set; offset outward
   // before taking a shell so the wall is outside rather than deep in its flat region.
   return Math.abs(bulbField(x,y,z)-.065)-.067;
  };
 }
}
// All combinations are approximate implicit distance fields. Evaluate only on
// the CPU mesh grid; the GPU renderer sees a conventional scalar-shaded mesh.
export function buildHybridField(recipe:HybridRecipe):Field{
 const rnd=random(recipe.seed),strength=recipe.strength;
 const signed=()=>recipe.seed===0?0:rnd()*2-1;
 const a=createField(recipe.a,1),b=createField(recipe.b,1+.18*signed());
 const angle=.24+.65*signed()*strength,c=Math.cos(angle),s=Math.sin(angle);
 const tilt=.4*signed()*strength,ct=Math.cos(tilt),st=Math.sin(tilt);
 const ox=.20*signed()*strength,oy=.20*signed()*strength,oz=.20*signed()*strength;
 const scale=1+.28*signed()*strength,phase=2*signed();
 const warp=recipe.warp*(.35+1.3*strength);
 const k=Math.max(.012,recipe.smoothness*(.65+.7*strength));
 return (x,y,z)=>{
  const ax=x+warp*Math.sin(y*2.7+phase),ay=y+warp*Math.sin(z*2.6-phase),az=z+warp*Math.sin(x*2.5+phase);
  const xx=c*ax-s*az,zz=s*ax+c*az;
  const by=ct*ay-st*zz,bz=st*ay+ct*zz;
  const da=a(ax,ay,az);
  const db=b((xx+ox)/scale,(by+oy)/scale,(bz+oz)/scale)*scale;
  // Widen or shrink B's influence without touching the first parent.
  const shifted=db-(strength-.5)*.15;
  const result=combine(da,shifted,recipe.operation,k,strength);
  return smoothMax(result,Math.hypot(x,y,z)-1.56,.08);
 };
}
export function createHybridForm(name:HybridName,material:T.ShaderMaterial,seed=0,strength=.5):T.Group{
 const recipe=hybridRecipe(name,seed,strength);
 const g=isoSurface(buildHybridField(recipe),46,1.72);
 g.computeBoundingBox();const box=g.boundingBox;
 if(!box||box.isEmpty()){g.dispose();throw new Error('Hybrid has no extractable surface. Try a different seed or gene strength.');}
 const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),extent=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(extent)||extent<=0){g.dispose();throw new Error('Hybrid bounds are invalid.');}
 g.translate(-center.x,-center.y,-center.z);const scale=3/extent;g.scale(scale,scale,scale);g.computeBoundingSphere();
 const group=new T.Group();group.userData.hybridRecipe=recipe;group.add(new T.Mesh(g,material));return group;
}
