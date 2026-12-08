import { useRef,useState, type ReactNode } from 'react';
import { ASPECTS, FORMS, type Params, type Aspect, type FormName } from '../state/params';
import { PALETTES, type SixStops } from '../engine/Palettes';
import { isHybridForm } from '../engine/HybridForms';
import { DEFORM_MODES,CHOREOGRAPHIES,type DeformMode,type Choreography } from '../engine/Motion';
import { PIGMENT_MODES,OPTICAL_MODES,SURFACE_MODES,BACKGROUND_MODES,type PigmentMode,type OpticalMode,type SurfaceMode,type BackgroundMode } from '../engine/Pigment';
import { GROUPS,type Action,type Group,type Locks } from '../state/Randomize';
import { MP4_SIZES,GIF_SIZES,type ExportFormat,type ExportOptions } from '../export/Recorder';
import { STRATA_PLACEMENTS,STRATA_FAMILIES,STRATA_COUPLINGS,type StrataPlacement,type StrataFamily,type StrataCoupling } from '../engine/Strata';
type Props={params:Params; update:(patch:Partial<Params>)=>void; hide:()=>void; reset:()=>void; png:()=>void; animate:(format:ExportFormat,options:ExportOptions)=>void;mp4Supported:boolean;cancelExport:()=>void; busy:boolean; progress:number; message:string;randomize:(a:Action)=>void;locks:Locks;toggleLock:(g:Group)=>void;undo:()=>void;redo:()=>void;canUndo:boolean;canRedo:boolean;saveRecipe:()=>void;loadRecipe:(file:File)=>void;storageOK:boolean};
type NumericKey={ [K in keyof Params]: Params[K] extends number ? K : never }[keyof Params];
const TABS=['Form','Motion','Palette','Airbrush','Optics','Strata','Random','Export'] as const;
export function ControlDeck({params:p,update,hide,reset,png,animate,mp4Supported,cancelExport,busy,progress,message,randomize,locks,toggleLock,undo,redo,canUndo,canRedo,saveRecipe,loadRecipe,storageOK}:Props){
 const recipeInput=useRef<HTMLInputElement>(null);
 const [mp4Size,setMp4Size]=useState<number>(1080),[gifSize,setGifSize]=useState<number>(540),[gifFPS,setGifFPS]=useState<10|20|25>(20);
 const [tab,setTab]=useState<typeof TABS[number]>('Form');
 const slider=(key:NumericKey,label:string,min:number,max:number,step:number=0.01):ReactNode=><label className="slider"><span>{label}<output>{Number(p[key].toFixed(2))}</output></span><input type="range" min={min} max={max} step={step} value={p[key]} onChange={e=>update({[key]:Number(e.currentTarget.value)})}/></label>;
 return <aside className="deck" aria-label="Studio controls">
  <header><div><div className="eyebrow">SCALAR / INK LAB · 01</div><h1>more noise candy<span>✳</span></h1></div><button onClick={hide} title="Hide controls (H)" aria-label="Hide controls">−</button></header>
  <div className="quick-actions"><button className="surprise" disabled={busy} onClick={()=>randomize('Surprise Me')}>✳ Surprise Me</button><button disabled={busy||(p.strataPlacement==='Strata Relief'?locks.Strata:locks.Geometry)} onClick={()=>randomize('Mutate')}>Mutate</button><button disabled={busy||!canUndo} onClick={undo} aria-label="Undo">↶</button><button disabled={busy||!canRedo} onClick={redo} aria-label="Redo">↷</button></div>
  <nav aria-label="Control sections">{TABS.map(t=><button key={t} aria-pressed={tab===t} className={tab===t?'selected':''} onClick={()=>setTab(t)}>{t}</button>)}</nav>
  <fieldset disabled={busy} className="controls">
   {tab==='Form'&&<>
    <label className="select">Sculptural subject<select value={p.form} onChange={e=>update({form:e.currentTarget.value as FormName})}>{FORMS.map(f=><option key={f}>{f}</option>)}</select></label>
    <div className="buttons"><button disabled={locks.Geometry} onClick={()=>randomize('Random Geometry')}>Random geometry</button><button onClick={()=>update({geometrySeed:0,hybridSeed:0,hybridStrength:.5})}>Original anatomy</button></div>
    {p.geometrySeed!==0&&<><label className="select">Anatomy variation<select value={p.geometryVariation} onChange={e=>update({geometryVariation:Number(e.currentTarget.value)})}>{[...new Set([.25,.5,.75,1,p.geometryVariation])].sort((a,b)=>a-b).map(x=><option value={x} key={x}>{Math.round(x*100)}%</option>)}</select></label><p className="note">Anatomy seed {p.geometrySeed}</p></>}
    {isHybridForm(p.form)&&<>
     <label className="select">Gene strength<select value={p.hybridStrength} onChange={e=>update({hybridStrength:Number(e.currentTarget.value)})}><option value={0}>Subtle</option><option value={.25}>Mild</option><option value={.5}>Balanced</option><option value={.75}>Strong</option><option value={1}>Extreme</option></select></label>
     <div className="buttons"><button onClick={()=>update({hybridSeed:(p.hybridSeed+1)>>>0})}>Breed variant</button><button onClick={()=>update({hybridSeed:0,hybridStrength:.5})}>Original genes</button></div>
     <p className="note">Genetic seed {p.hybridSeed} · geometry only; ink and motion are preserved.</p>
    </>}
    <div className="buttons"><button onClick={()=>update({playing:!p.playing})}>{p.playing?'Pause':'Play'}</button><button onClick={reset}>Reset recipe</button></div>
   </>}
   {tab==='Motion'&&<>
    <button disabled={locks.Motion} onClick={()=>randomize('Random Motion')}>Random motion</button>
    <label className="select">Primary deformation<select value={p.motionMode} onChange={e=>update({motionMode:e.currentTarget.value as DeformMode})}>{DEFORM_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="select">Secondary deformation<select value={p.motionSecondary} onChange={e=>update({motionSecondary:e.currentTarget.value as DeformMode})}>{DEFORM_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('motionBlend','Secondary blend',0,1)}{slider('deform','Deformation intensity',0,2)}{slider('motionFrequency','Spatial frequency',.5,3,.05)}{slider('motionCycles','Deformation cycles / loop',1,5,1)}{slider('motionPhase','Deformation phase',0,1)}
    <label className="select">Spatial choreography<select value={p.choreography} onChange={e=>update({choreography:e.currentTarget.value as Choreography})}>{CHOREOGRAPHIES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('choreographyAmount','Choreography intensity',0,1)}{slider('turns','Rotation turns / loop',0,4,1)}{slider('duration','Loop seconds',2,12,1)}
    <div className="buttons"><button onClick={()=>update({playing:!p.playing})}>{p.playing?'Pause':'Play'}</button><button onClick={()=>update({motionMode:'Still',motionBlend:0,choreography:'Suspended'})}>Still sculpture</button></div>
    <p className="note">All deformation and choreography cycles use the same seamless loop clock. Pendulum and Suspended ignore rotation turns.</p>
   </>}
   {tab==='Palette'&&<>
    <div className="buttons"><button disabled={locks.Palette} onClick={()=>randomize('Shuffle Colors')}>Shuffle colors</button><button disabled={locks.Palette} onClick={()=>randomize('Shuffle Stops')}>Shuffle stops</button><button disabled={locks.Palette} onClick={()=>randomize('Reverse Stops')}>Reverse</button></div>
    <label className="select">Ink recipe<select value={p.palette} onChange={e=>{const i=Number(e.currentTarget.value);if(i>=0)update({palette:i,stops:[...PALETTES[i].stops]});}}>{PALETTES.map((a,i)=><option value={i} key={a.name}>{a.name}</option>)}<option value={-1}>Custom ink</option></select></label>
    <div className="swatches">{p.stops.map((hex,i)=><label key={i} title={hex}><input type="color" aria-label={'Color stop '+(i+1)} value={hex} onChange={e=>{const stops=[...p.stops] as SixStops;stops[i]=e.currentTarget.value;update({stops,palette:-1});}}/><small>{i+1}</small></label>)}</div>
    {slider('frequency','Palette frequency',.4,3)}{slider('phase','Phase offset',0,1)}{slider('cycles','Color cycles / loop',-4,4,1)}
    {slider('saturation','Saturation',0,1.8,.02)}{slider('contrast','Contrast',.5,1.7,.02)}{slider('brightness','Brightness',-.25,.25,.01)}
    <button onClick={()=>update({saturation:1,contrast:1,brightness:0})}>Reset color grade</button>
   </>}
   {tab==='Airbrush'&&<>
    <button disabled={locks.Pigment} onClick={()=>randomize('Random Pigment')}>Random pigment</button>
    <label className="select">Pigment texture<select value={p.pigmentMode} onChange={e=>{const mode=e.currentTarget.value as PigmentMode;update({pigmentMode:mode,pigmentMix:mode==='Original Powder'?0:(p.pigmentMix||.75)});}}>{PIGMENT_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('pigmentMix','Texture blend',0,1)}{slider('pigmentClump','Particle clustering',0,1)}{slider('pigmentAnisotropy','Directional spray',0,1)}{slider('diffusionMix','Soft / crisp blend',0,1)}
    {slider('blur','Diffusion radius',0,48,.5)}{slider('preDither','Pre-LUT stipple',0,.3,.005)}{slider('grain','Emulsion grain',0,.5,.005)}{slider('grainScale','Grain scale',.5,4,.1)}{slider('grainFPS','Grain boil FPS',6,30,1)}{slider('chroma','Chroma spread',0,8,.1)}{slider('fresnel','Fresnel power',.25,6,.05)}
   </>}
   {tab==='Optics'&&<>
    <div className="buttons"><button disabled={locks.Optics} onClick={()=>randomize('Random Optics')}>Random optics</button><button disabled={locks.Atmosphere} onClick={()=>randomize('Random Atmosphere')}>Random atmosphere</button></div>
    <label className="select">Optical dispersion<select value={p.opticalMode} onChange={e=>{const mode=e.currentTarget.value as OpticalMode;update({opticalMode:mode,opticalMix:mode==='Radial Dispersion'?0:(p.opticalMix||.75)});}}>{OPTICAL_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('opticalMix','Optical blend',0,1)}{slider('chroma','Spectral separation',0,8,.1)}{slider('opticalAngle','Prism / spray angle',0,1)}{slider('opticalFrequency','Optical frequency',.5,12,.1)}
    <label className="select">Sculpture ink field<select value={p.surfaceMode} onChange={e=>{const mode=e.currentTarget.value as SurfaceMode;update({surfaceMode:mode,surfaceAmount:mode==='Plain Scalar'?0:(p.surfaceAmount||.65)});}}>{SURFACE_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('surfaceAmount','Surface field strength',0,1)}{slider('surfaceFrequency','Surface scale',.5,10,.1)}
    <label className="select">Atmospheric field<select value={p.backgroundMode} onChange={e=>{const mode=e.currentTarget.value as BackgroundMode;update({backgroundMode:mode,backgroundMix:mode==='Original Atmosphere'?0:(p.backgroundMix||.8)});}}>{BACKGROUND_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('backgroundMix','Atmosphere blend',0,1)}{slider('backgroundFrequency','Atmosphere scale',.5,6,.1)}
    <button onClick={()=>update({opticalMode:'Radial Dispersion',opticalMix:0,opticalAngle:0,opticalFrequency:3,surfaceMode:'Plain Scalar',surfaceAmount:0,surfaceFrequency:3,backgroundMode:'Original Atmosphere',backgroundMix:0,backgroundFrequency:2})}>Original optical field</button>
   </>}
   {tab==='Strata'&&<>
    <label className="select">Expression<select value={p.strataPlacement} onChange={e=>update({strataPlacement:e.currentTarget.value as StrataPlacement})}>{STRATA_PLACEMENTS.map(x=><option key={x}>{x}</option>)}</select></label>
    <p className="note">Relief: full-screen optical carving. Skin: object-space strata on actual sculptures. + Sculpture: original sculpture against a strata field.</p>
    <div className="buttons"><button disabled={locks.Strata} onClick={()=>randomize('Random Strata')}>Random strata</button><button disabled={locks.Strata} onClick={()=>randomize('Breed Strata')}>Breed offspring</button></div>
    <label className="select">Parent A<select value={p.strataA} onChange={e=>update({strataA:e.currentTarget.value as StrataFamily})}>{STRATA_FAMILIES.map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="select">Parent B<select value={p.strataB} onChange={e=>update({strataB:e.currentTarget.value as StrataFamily})}>{STRATA_FAMILIES.map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="select">Coupling operator<select value={p.strataCoupling} onChange={e=>update({strataCoupling:e.currentTarget.value as StrataCoupling})}>{STRATA_COUPLINGS.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('strataStrength','Breed strength',0,2,0.05)}
    <div className="buttons"><button onClick={()=>update({strataStrength:0})}>Solo A</button><button onClick={()=>update({strataA:p.strataB,strataB:p.strataA,strataDensity:p.strataBDensity,strataBDensity:p.strataDensity,strataWarp:p.strataBWarp,strataBWarp:p.strataWarp,strataTwist:p.strataBTwist,strataBTwist:p.strataTwist,strataDetail:p.strataBDetail,strataBDetail:p.strataDetail,strataSymmetry:p.strataBSymmetry,strataBSymmetry:p.strataSymmetry,strataMotion:p.strataBMotion,strataBMotion:p.strataMotion})}>Swap parents</button></div>
    {slider('strataZoom','Field scale',0.4,2,0.05)}{slider('strataRelief','Optical relief',0,2,0.05)}{slider('strataSharpness','Strata edge definition',0,1,0.05)}{slider('strataMix','Skin blend',0,1,0.05)}
    <details><summary>Parent A genes</summary>{slider('strataDensity','Density',3,24,0.05)}{slider('strataWarp','Warp',0,3,0.05)}{slider('strataTwist','Twist',0,5,0.05)}{slider('strataDetail','Detail',0,2,0.05)}{slider('strataSymmetry','Symmetry',2,14,0.05)}{slider('strataMotion','Motion',0,2,0.05)}</details>
    <details><summary>Parent B genes</summary>{slider('strataBDensity','Density',3,24,0.05)}{slider('strataBWarp','Warp',0,3,0.05)}{slider('strataBTwist','Twist',0,5,0.05)}{slider('strataBDetail','Detail',0,2,0.05)}{slider('strataBSymmetry','Symmetry',2,14,0.05)}{slider('strataBMotion','Motion',0,2,0.05)}{slider('strataBScale','Scale',0.3,3,0.05)}{slider('strataBAngle','Angle',-180,180,1)}{slider('strataBPhase','Phase',0,6.28318530718,0.05)}{slider('strataBCycles','Tempo',1,4,1)}</details>
    <details><summary>Living Fordite genes</summary>{slider('strataLayers','Layers',4,38,1)}{slider('strataFold','Fold',0,3,0.05)}{slider('strataDeposition','Deposition',0,2,0.05)}{slider('strataCut','Cut depth',-2,2,0.05)}{slider('strataTilt','Tilt',-1,1,0.05)}{slider('strataGrowth','Growth',0,2,0.05)}{slider('strataCompression','Compression',0,1,0.05)}{slider('strataErosion','Erosion',0,2,0.05)}{slider('strataSlip','Slip',0,2,0.05)}{slider('strataTempo','Material tempo',1,4,1)}{slider('strataSeed','Seed',0,1000,1)}</details>
    <button onClick={()=>update({strataPlacement:'Sculpture'})}>Return to original sculpture</button>
   </>}
   {tab==='Random'&&<>
    <p className="note">Locks protect categories from randomization, not manual editing. Mutate changes anatomy, or breeds the current Strata Relief. Surprise Me preserves the selected expression.</p>
    <div className="lock-grid">{GROUPS.map(g=><label key={g}><input type="checkbox" checked={locks[g]} onChange={()=>toggleLock(g)}/>{g}</label>)}</div>
    <div className="buttons"><button onClick={()=>randomize('Surprise Me')}>Surprise Me</button><button disabled={locks.Geometry} onClick={()=>randomize('Mutate')}>Mutate anatomy</button></div>
    <div className="buttons"><button disabled={locks.Geometry} onClick={()=>randomize('Random Geometry')}>Random geometry</button><button disabled={locks.Palette} onClick={()=>randomize('Shuffle Colors')}>Shuffle colors</button></div>
    <div className="buttons"><button disabled={locks.Motion} onClick={()=>randomize('Random Motion')}>Random motion</button><button disabled={locks.Pigment} onClick={()=>randomize('Random Pigment')}>Random pigment</button></div>
    <div className="buttons"><button disabled={locks.Optics} onClick={()=>randomize('Random Optics')}>Random optics</button><button disabled={locks.Atmosphere} onClick={()=>randomize('Random Atmosphere')}>Random atmosphere</button></div>
    <button onClick={reset}>New design</button>
   </>}
   {tab==='Export'&&<>
    <div className="buttons"><button onClick={saveRecipe}>Save recipe</button><button onClick={()=>recipeInput.current?.click()}>Load recipe</button></div>
    <input ref={recipeInput} type="file" accept=".json,application/json" hidden onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)loadRecipe(file);}}/>
    <p className="note">{storageOK?'Current recipe autosaves on this device.':'Local storage unavailable; save a recipe file to keep your design.'}</p>
    <label className="select">Canvas aspect<select value={p.aspect} onChange={e=>update({aspect:e.currentTarget.value as Aspect})}>{ASPECTS.map(a=><option key={a}>{a}</option>)}</select></label>
    <p className="note">Exactly one {p.duration}s loop · current aspect · no duplicated endpoint.</p>
    <label className="select">MP4 size (long edge)<select value={mp4Size} onChange={e=>setMp4Size(Number(e.currentTarget.value))}>{MP4_SIZES.map(x=><option key={x} value={x}>{x} px</option>)}</select></label>
    <button onClick={()=>animate('mp4',{longEdge:mp4Size,gifFPS})} disabled={!mp4Supported}>Export MP4 · 30 fps</button>
    {!mp4Supported&&<p className="note">H.264 WebCodecs unavailable in this browser; GIF remains available.</p>}
    <label className="select">GIF size (long edge)<select value={gifSize} onChange={e=>setGifSize(Number(e.currentTarget.value))}>{GIF_SIZES.map(x=><option key={x} value={x}>{x} px</option>)}</select></label>
    <label className="select">GIF frame rate<select value={gifFPS} onChange={e=>setGifFPS(Number(e.currentTarget.value) as 10|20|25)}>{[10,20,25].map(x=><option key={x} value={x}>{x} fps</option>)}</select></label>
    <button onClick={()=>animate('gif',{longEdge:gifSize,gifFPS})}>Export GIF · infinite repeat</button>
    <button onClick={png}>PNG snapshot</button>
    <p className="note">Frame-by-frame encoding. Keep this page visible. Start at 1080 MP4 / 540 GIF on iPhone. GIF has a 256-color limit per frame and can be large with grain.</p>
   </>}
  </fieldset>
  {busy&&<><progress max={1} value={progress} aria-label="Export progress"/><button onClick={cancelExport}>Cancel export</button></>}
  {message&&<p className="note" role="status">{message}</p>}
  <footer>16-bit scalar <i/> Oklab ink <i/> analog boil</footer>
 </aside>;
}
