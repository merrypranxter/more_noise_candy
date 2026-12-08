import { freshParams,FORMS,ASPECTS,type Params } from './params';
import { PALETTES,type SixStops } from '../engine/Palettes';
import { DEFORM_MODES,CHOREOGRAPHIES } from '../engine/Motion';
import { PIGMENT_MODES,OPTICAL_MODES,SURFACE_MODES,BACKGROUND_MODES } from '../engine/Pigment';
import { emptyLocks,GROUPS,type Locks } from './Randomize';
import { STRATA_PLACEMENTS,STRATA_FAMILIES,STRATA_COUPLINGS } from '../engine/Strata';
export const STORAGE_KEY='more-noise-candy:studio:v1';
export type NumericKey={ [K in keyof Params]: Params[K] extends number ? K : never }[keyof Params];
const limits:Record<NumericKey,[number,number,boolean?]>={
 hybridSeed:[0,4294967295,true],hybridStrength:[0,1],geometrySeed:[0,4294967295,true],geometryVariation:[0,1],
 deform:[0,2],turns:[0,4,true],duration:[2,12,true],motionBlend:[0,1],motionCycles:[1,5,true],motionFrequency:[.5,3],motionPhase:[0,1],choreographyAmount:[0,1],
 palette:[-1,PALETTES.length-1,true],frequency:[.4,3],phase:[0,1],cycles:[-4,4,true],
 blur:[0,48],preDither:[0,.3],grain:[0,.5],grainScale:[.5,4],grainFPS:[6,30,true],chroma:[0,8],fresnel:[.25,6],
 pigmentMix:[0,1],diffusionMix:[0,1],pigmentClump:[0,1],pigmentAnisotropy:[0,1],
 opticalMix:[0,1],opticalAngle:[0,1],opticalFrequency:[.5,12],surfaceAmount:[0,1],surfaceFrequency:[.5,10],
 backgroundMix:[0,1],backgroundFrequency:[.5,6],saturation:[0,1.8],contrast:[.5,1.7],brightness:[-.25,.25],
 strataDensity:[3,24],strataWarp:[0,3],strataTwist:[0,5],strataDetail:[0,2],strataSymmetry:[2,14],strataMotion:[0,2],strataBDensity:[3,24],strataBWarp:[0,3],strataBTwist:[0,5],strataBDetail:[0,2],strataBSymmetry:[2,14],strataBMotion:[0,2],strataStrength:[0,2],strataBScale:[0.3,3],strataBAngle:[-180,180],strataBPhase:[0,6.28318530718],strataBCycles:[1,4,true],strataLayers:[4,38,true],strataZoom:[0.4,2],strataRelief:[0,2],strataSharpness:[0,1],strataMix:[0,1],strataFold:[0,3],strataDeposition:[0,2],strataCut:[-2,2],strataTilt:[-1,1],strataGrowth:[0,2],strataCompression:[0,1],strataErosion:[0,2],strataSlip:[0,2],strataSeed:[0,1000,true],strataTempo:[1,4,true]
};
function object(v:unknown):Record<string,unknown>{
 if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('Invalid recipe object.');
 return v as Record<string,unknown>;
}
function choice<T extends string>(value:unknown,list:readonly T[],fallback:T):T{
 return typeof value==='string'&&(list as readonly string[]).includes(value)?value as T:fallback;
}
export function validateParams(value:unknown):Params{
 const v=object(value),p=freshParams();
 for(const key of Object.keys(limits) as NumericKey[]){
  const x=v[key], [min,max,integer]=limits[key];
  if(typeof x==='number'&&Number.isFinite(x)){const n=Math.min(max,Math.max(min,x));p[key]=integer?Math.round(n):n;}
 }
 p.form=choice(v.form,FORMS,p.form);p.aspect=choice(v.aspect,ASPECTS,p.aspect);
 p.motionMode=choice(v.motionMode,DEFORM_MODES,p.motionMode);p.motionSecondary=choice(v.motionSecondary,DEFORM_MODES,p.motionSecondary);
 p.choreography=choice(v.choreography,CHOREOGRAPHIES,p.choreography);
 p.pigmentMode=choice(v.pigmentMode,PIGMENT_MODES,p.pigmentMode);p.opticalMode=choice(v.opticalMode,OPTICAL_MODES,p.opticalMode);
 p.surfaceMode=choice(v.surfaceMode,SURFACE_MODES,p.surfaceMode);p.backgroundMode=choice(v.backgroundMode,BACKGROUND_MODES,p.backgroundMode);
 p.strataPlacement=choice(v.strataPlacement,STRATA_PLACEMENTS,p.strataPlacement);p.strataA=choice(v.strataA,STRATA_FAMILIES,p.strataA);p.strataB=choice(v.strataB,STRATA_FAMILIES,p.strataB);p.strataCoupling=choice(v.strataCoupling,STRATA_COUPLINGS,p.strataCoupling);
 if(typeof v.playing==='boolean')p.playing=v.playing;
 if(Array.isArray(v.stops)&&v.stops.length===6&&v.stops.every(x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)))p.stops=[...v.stops] as SixStops;
 else if(p.palette>=0)p.stops=[...PALETTES[p.palette].stops];
 if(p.palette>=0&&p.stops.some((x,i)=>x.toLowerCase()!==PALETTES[p.palette].stops[i].toLowerCase()))p.palette=-1;
 return p;
}
export function cloneParams(p:Params):Params{return {...p,stops:[...p.stops]};}
export function sameParams(a:Params,b:Params):boolean{return JSON.stringify(a)===JSON.stringify(b);}
export function encodeRecipe(p:Params):string{return JSON.stringify({schemaVersion:1,app:'more-noise-candy',params:p},null,2);}
export function decodeRecipe(text:string):Params{
 if(text.length>200000)throw new Error('Recipe exceeds 200 KB.');
 const v=object(JSON.parse(text));if(v.schemaVersion!==1||v.app!=='more-noise-candy')throw new Error('Unsupported Noise Candy recipe.');
 return validateParams(v.params);
}
export function restoreSession():{params:Params;locks:Locks}{
 try{
  const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return {params:freshParams(),locks:emptyLocks()};
  const v=object(JSON.parse(raw));if(v.schemaVersion!==1)throw new Error('Unsupported session.');
  const locks=emptyLocks(),saved=v.locks&&typeof v.locks==='object'?v.locks as Record<string,unknown>:{};
  for(const g of GROUPS)if(typeof saved[g]==='boolean')locks[g]=saved[g] as boolean;
  return {params:validateParams(v.params),locks};
 }catch{return {params:freshParams(),locks:emptyLocks()};}
}
export function saveSession(p:Params,locks:Locks):boolean{
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify({schemaVersion:1,params:p,locks}));return true;}catch{return false;}
}
export function downloadRecipe(p:Params){
 const url=URL.createObjectURL(new Blob([encodeRecipe(p)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='noise-candy-'+Date.now()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
