import { FORMS,type Params } from './params';
import { PALETTES,type SixStops } from '../engine/Palettes';
import { DEFORM_MODES,CHOREOGRAPHIES } from '../engine/Motion';
import { PIGMENT_MODES,OPTICAL_MODES,SURFACE_MODES,BACKGROUND_MODES } from '../engine/Pigment';
import { isHybridForm } from '../engine/HybridForms';

import { STRATA_FAMILIES,STRATA_COUPLINGS } from '../engine/Strata';
export const GROUPS=['Geometry','Palette','Motion','Pigment','Optics','Atmosphere','Strata'] as const;
export type Group=typeof GROUPS[number];
export type Locks=Record<Group,boolean>;
export const emptyLocks=():Locks=>({Geometry:false,Palette:false,Motion:false,Pigment:false,Optics:false,Atmosphere:false,Strata:false});
export const ACTIONS=['Surprise Me','Mutate','Random Geometry','Shuffle Colors','Shuffle Stops','Reverse Stops','Random Motion','Random Pigment','Random Optics','Random Atmosphere','Random Strata','Breed Strata'] as const;
export type Action=typeof ACTIONS[number];
type RNG=()=>number;
export function seeded(seed:number):RNG{
 let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
export function newSeed():number{
 const n=new Uint32Array(1);
 if(typeof crypto!=='undefined'&&typeof crypto.getRandomValues==='function')crypto.getRandomValues(n);else n[0]=Math.floor(Math.random()*4294967296);
 return n[0]||1;
}
const range=(r:RNG,a:number,b:number)=>Math.round((a+(b-a)*r())*1000)/1000;
const int=(r:RNG,a:number,b:number)=>a+Math.floor(r()*(b-a+1));
const pick=<T>(r:RNG,items:readonly T[]):T=>items[Math.floor(r()*items.length)];
function other<T>(r:RNG,items:readonly T[],old:T):T{const options=items.filter(x=>x!==old);return pick(r,options.length?options:items);}
const gene=(r:RNG)=>1+Math.floor(r()*4294967295);
function palettePatch(p:Params,r:RNG):Partial<Params>{
 const all=PALETTES.map((_,i)=>i),i=other(r,all,p.palette);
 return {palette:i,stops:[...PALETTES[i].stops]};
}
function geometryPatch(p:Params,r:RNG,mutate:boolean):Partial<Params>{
 const form=mutate?p.form:other(r,FORMS,p.form);
 return {form,geometrySeed:gene(r),geometryVariation:mutate?range(r,.65,1):range(r,.22,.72),
  hybridSeed:isHybridForm(form)?gene(r):0,hybridStrength:isHybridForm(form)?pick(r,[.25,.5,.75,1]):.5};
}
function motionPatch(p:Params,r:RNG):Partial<Params>{
 const primary=other(r,DEFORM_MODES.slice(1),p.motionMode);
 return {motionMode:primary,motionSecondary:other(r,DEFORM_MODES,primary),motionBlend:r()<.30?0:range(r,.15,.65),deform:range(r,.35,1.65),motionFrequency:range(r,.7,2.1),motionCycles:int(r,1,3),motionPhase:range(r,0,1),choreography:other(r,CHOREOGRAPHIES,p.choreography),choreographyAmount:range(r,.45,1),turns:int(r,0,2)};
}
function pigmentPatch(p:Params,r:RNG):Partial<Params>{
 const mode=other(r,PIGMENT_MODES,p.pigmentMode);
 return {pigmentMode:mode,pigmentMix:mode==='Original Powder'?0:range(r,.45,.95),pigmentClump:range(r,.15,.95),pigmentAnisotropy:r()<.5?0:range(r,.1,.55),diffusionMix:range(r,.65,.95),blur:range(r,8,30),preDither:range(r,.045,.18),grain:range(r,.09,.30),grainScale:range(r,.65,2),grainFPS:int(r,10,20)};
}
function opticsPatch(p:Params,r:RNG):Partial<Params>{
 const mode=other(r,OPTICAL_MODES,p.opticalMode),surface=other(r,SURFACE_MODES,p.surfaceMode);
 return {opticalMode:mode,opticalMix:mode==='Radial Dispersion'?0:range(r,.35,.9),opticalAngle:range(r,0,1),opticalFrequency:range(r,1,7),chroma:range(r,.6,4),fresnel:range(r,.8,3.8),surfaceMode:surface,surfaceAmount:surface==='Plain Scalar'?0:range(r,.25,.72),surfaceFrequency:range(r,1,6)};
}
function atmospherePatch(p:Params,r:RNG):Partial<Params>{
 const mode=other(r,BACKGROUND_MODES,p.backgroundMode);
 return {backgroundMode:mode,backgroundMix:mode==='Original Atmosphere'?0:range(r,.45,1),backgroundFrequency:range(r,.7,3.5)};
}
function strataPatch(p:Params,r:RNG,breed:boolean):Partial<Params>{
 const a=breed?p.strataA:other(r,STRATA_FAMILIES,p.strataA),b=other(r,STRATA_FAMILIES,p.strataB);
 return {strataPlacement:p.strataPlacement==='Sculpture'?'Strata Relief':p.strataPlacement,strataA:a,strataB:b,strataCoupling:other(r,STRATA_COUPLINGS,p.strataCoupling),strataStrength:range(r,.55,1.6),strataDensity:breed?p.strataDensity:range(r,6,20),strataBDensity:range(r,5,22),strataWarp:breed?p.strataWarp:range(r,.5,2.2),strataBWarp:range(r,.4,2.4),strataBScale:range(r,.55,1.8),strataBAngle:range(r,-150,150),strataBPhase:range(r,0,6.28),strataBCycles:int(r,1,3),strataSeed:int(r,0,1000),strataFold:range(r,.5,2.3),strataLayers:int(r,8,24)};
}
function shuffled(stops:SixStops,r:RNG):SixStops{
 const a=[...stops] as SixStops;
 for(let i=a.length-1;i>0;i--){const j=int(r,0,i);[a[i],a[j]]=[a[j],a[i]];}
 if(a.every((x,i)=>x===stops[i]))a.push(a.shift()!);
 return a;
}
export function randomPatch(p:Params,action:Action,locks:Locks,seed:number):Partial<Params>{
 const r=seeded(seed);let patch:Partial<Params>={};
 const put=(group:Group,fn:()=>Partial<Params>)=>{if(!locks[group])patch={...patch,...fn()};};
 switch(action){
 case 'Surprise Me':
  put('Geometry',()=>geometryPatch(p,r,false));
  put('Palette',()=>({...palettePatch(p,r),frequency:range(r,.8,2.4),phase:range(r,0,1),cycles:pick(r,[0,0,0,1,-1,2]),saturation:range(r,.9,1.35),contrast:range(r,.88,1.25),brightness:range(r,-.045,.045)}));
  put('Motion',()=>motionPatch(p,r));put('Pigment',()=>pigmentPatch(p,r));put('Optics',()=>opticsPatch(p,r));put('Atmosphere',()=>atmospherePatch(p,r));
  put('Strata',()=>p.strataPlacement==='Sculpture'?{}:strataPatch(p,r,false));break;
 case 'Mutate':if(p.strataPlacement==='Strata Relief')put('Strata',()=>strataPatch(p,r,true));else put('Geometry',()=>geometryPatch(p,r,true));break;
 case 'Random Geometry':put('Geometry',()=>geometryPatch(p,r,false));break;
 case 'Shuffle Colors':put('Palette',()=>palettePatch(p,r));break;
 case 'Shuffle Stops':put('Palette',()=>({palette:-1,stops:shuffled(p.stops,r)}));break;
 case 'Reverse Stops':put('Palette',()=>({palette:-1,stops:[...p.stops].reverse() as SixStops}));break;
 case 'Random Motion':put('Motion',()=>motionPatch(p,r));break;
 case 'Random Pigment':put('Pigment',()=>pigmentPatch(p,r));break;
 case 'Random Optics':put('Optics',()=>opticsPatch(p,r));break;
 case 'Random Atmosphere':put('Atmosphere',()=>atmospherePatch(p,r));break;
 case 'Random Strata':put('Strata',()=>strataPatch(p,r,false));break;
 case 'Breed Strata':put('Strata',()=>strataPatch(p,r,true));break;
 }
 return patch;
}
