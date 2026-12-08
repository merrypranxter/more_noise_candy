import { PALETTES, type SixStops } from '../engine/Palettes';
import type { DeformMode,Choreography } from '../engine/Motion';
import type { PigmentMode,OpticalMode,SurfaceMode,BackgroundMode } from '../engine/Pigment';
export const FORMS = ['Twisted Torus Ribbon','Radial Sunburst','Sculpted Lissajous Knot','Morphing Organic Cluster','Gyroid Chroma Relic','Prismatic Mycelium','Chimeric Cathedral','Morphogenetic Fossil','Hopf Fiber Cathedral','Clifford Torus Projection','Superformula Organism','Lorenz Silk Relic','Dini Spiral Shell','Penta-Braided Knot','Mandelbulb Organ','Quaternion Julia Cocoon','Velvet Menger Relic','Sierpinski Coral','Recursive Pearl Bloom','Silica Diatom','Radiolarian Exoskeleton','Voronoi Cellarium','Phyllotactic Carapace','Xenovascular Tree','Coccolith Rosette','Mandelgyroid Organ','Silica Julia Chimera','Recursive Cellarium','Superformula Cytoskeleton','Mycelial Torus','Fractal Amniotic Shell'] as const;
export type FormName = typeof FORMS[number];
export const ASPECTS = ['1:1','9:16','16:9','Full'] as const;
export type Aspect = typeof ASPECTS[number];
export interface Params {
 form: FormName; geometrySeed:number; geometryVariation:number; hybridSeed:number; hybridStrength:number; deform:number; turns:number; duration:number; playing:boolean;
 motionMode:DeformMode; motionSecondary:DeformMode; motionBlend:number; motionCycles:number; motionFrequency:number; motionPhase:number;
 choreography:Choreography; choreographyAmount:number;
 palette:number; stops:SixStops; frequency:number; phase:number; cycles:number;
 blur:number; preDither:number; grain:number; grainScale:number; grainFPS:number; chroma:number; fresnel:number;
 pigmentMode:PigmentMode; pigmentMix:number; diffusionMix:number; pigmentClump:number; pigmentAnisotropy:number;
 opticalMode:OpticalMode; opticalMix:number; opticalAngle:number; opticalFrequency:number;
 surfaceMode:SurfaceMode; surfaceAmount:number; surfaceFrequency:number;
 backgroundMode:BackgroundMode; backgroundMix:number; backgroundFrequency:number;
 saturation:number; contrast:number; brightness:number;
 aspect:Aspect;
}
export const DEFAULTS:Params = {
 form:FORMS[0],geometrySeed:0,geometryVariation:.65,hybridSeed:0,hybridStrength:.5,deform:0.65,turns:1,duration:6,playing:true,
 motionMode:'Original Drift',motionSecondary:'Organic Breathing',motionBlend:0,motionCycles:1,motionFrequency:1,motionPhase:0,
 choreography:'Original Orbit',choreographyAmount:1,
 palette:0,stops:[...PALETTES[0].stops],frequency:1.34,phase:0.68,cycles:0,
 blur:15,preDither:0.065,grain:0.12,grainScale:1.0,grainFPS:15,chroma:0.85,fresnel:1.75,
 pigmentMode:'Original Powder',pigmentMix:0,diffusionMix:.82,pigmentClump:.6,pigmentAnisotropy:0,
 opticalMode:'Radial Dispersion',opticalMix:0,opticalAngle:0,opticalFrequency:3,
 surfaceMode:'Plain Scalar',surfaceAmount:0,surfaceFrequency:3,
 backgroundMode:'Original Atmosphere',backgroundMix:0,backgroundFrequency:2,
 saturation:1,contrast:1,brightness:0,aspect:'Full'
};
export function freshParams():Params {return {...DEFAULTS,stops:[...DEFAULTS.stops]};}
