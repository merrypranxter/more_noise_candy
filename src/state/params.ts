import { PALETTES, type SixStops } from '../engine/Palettes';
import type { DeformMode,Choreography } from '../engine/Motion';
import type { PigmentMode,OpticalMode,SurfaceMode,BackgroundMode } from '../engine/Pigment';
import type { StrataPlacement,StrataFamily,StrataCoupling } from '../engine/Strata';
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
 strataPlacement:StrataPlacement; strataA:StrataFamily; strataB:StrataFamily; strataCoupling:StrataCoupling;
 strataDensity:number; strataWarp:number; strataTwist:number; strataDetail:number; strataSymmetry:number; strataMotion:number; strataBDensity:number; strataBWarp:number; strataBTwist:number; strataBDetail:number; strataBSymmetry:number; strataBMotion:number; strataStrength:number; strataBScale:number; strataBAngle:number; strataBPhase:number; strataBCycles:number; strataLayers:number; strataZoom:number; strataRelief:number; strataSharpness:number; strataMix:number; strataFold:number; strataDeposition:number; strataCut:number; strataTilt:number; strataGrowth:number; strataCompression:number; strataErosion:number; strataSlip:number; strataSeed:number; strataTempo:number;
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
 saturation:1,contrast:1,brightness:0,
 strataPlacement:'Sculpture',strataA:'Fordite Cutaway',strataB:'Living Agate',strataCoupling:'Taffy Fold',
 strataDensity:12,strataWarp:1.1,strataTwist:0.4,strataDetail:0.65,strataSymmetry:6,strataMotion:1,strataBDensity:10,strataBWarp:1.2,strataBTwist:0.6,strataBDetail:0.8,strataBSymmetry:7,strataBMotion:1,strataStrength:0.85,strataBScale:1,strataBAngle:20,strataBPhase:0,strataBCycles:1,strataLayers:12,strataZoom:1,strataRelief:0.8,strataSharpness:0.65,strataMix:0.8,strataFold:1.35,strataDeposition:1.2,strataCut:0,strataTilt:0.25,strataGrowth:0.7,strataCompression:0.45,strataErosion:0,strataSlip:0.35,strataSeed:7,strataTempo:1,aspect:'Full'
};
export function freshParams():Params {return {...DEFAULTS,stops:[...DEFAULTS.stops]};}
