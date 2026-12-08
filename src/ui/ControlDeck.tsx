import { useState, type ReactNode } from 'react';
import { ASPECTS, FORMS, type Params, type Aspect, type FormName } from '../state/params';
import { PALETTES, type SixStops } from '../engine/Palettes';
import { isHybridForm } from '../engine/HybridForms';
import { DEFORM_MODES,CHOREOGRAPHIES,type DeformMode,type Choreography } from '../engine/Motion';
import { PIGMENT_MODES,OPTICAL_MODES,SURFACE_MODES,BACKGROUND_MODES,type PigmentMode,type OpticalMode,type SurfaceMode,type BackgroundMode } from '../engine/Pigment';
type Props={params:Params; update:(patch:Partial<Params>)=>void; hide:()=>void; reset:()=>void; png:()=>void; webm:()=>void; supported:boolean; busy:boolean; progress:number; message:string};
type NumericKey={ [K in keyof Params]: Params[K] extends number ? K : never }[keyof Params];
const TABS=['Form','Motion','Palette','Airbrush','Optics','Export'] as const;
export function ControlDeck({params:p,update,hide,reset,png,webm,supported,busy,progress,message}:Props){
 const [tab,setTab]=useState<typeof TABS[number]>('Form');
 const slider=(key:NumericKey,label:string,min:number,max:number,step:number=0.01):ReactNode=><label className="slider"><span>{label}<output>{Number(p[key].toFixed(2))}</output></span><input type="range" min={min} max={max} step={step} value={p[key]} onChange={e=>update({[key]:Number(e.currentTarget.value)})}/></label>;
 return <aside className="deck" aria-label="Studio controls">
  <header><div><div className="eyebrow">SCALAR / INK LAB · 01</div><h1>more noise candy<span>✳</span></h1></div><button onClick={hide} title="Hide controls (H)" aria-label="Hide controls">−</button></header>
  <nav aria-label="Control sections">{TABS.map(t=><button key={t} aria-pressed={tab===t} className={tab===t?'selected':''} onClick={()=>setTab(t)}>{t}</button>)}</nav>
  <fieldset disabled={busy} className="controls">
   {tab==='Form'&&<>
    <label className="select">Sculptural subject<select value={p.form} onChange={e=>update({form:e.currentTarget.value as FormName})}>{FORMS.map(f=><option key={f}>{f}</option>)}</select></label>
    {isHybridForm(p.form)&&<>
     <label className="select">Gene strength<select value={p.hybridStrength} onChange={e=>update({hybridStrength:Number(e.currentTarget.value)})}><option value={0}>Subtle</option><option value={.25}>Mild</option><option value={.5}>Balanced</option><option value={.75}>Strong</option><option value={1}>Extreme</option></select></label>
     <div className="buttons"><button onClick={()=>update({hybridSeed:(p.hybridSeed+1)>>>0})}>Breed variant</button><button onClick={()=>update({hybridSeed:0,hybridStrength:.5})}>Original genes</button></div>
     <p className="note">Genetic seed {p.hybridSeed} · geometry only; ink and motion are preserved.</p>
    </>}
    <div className="buttons"><button onClick={()=>update({playing:!p.playing})}>{p.playing?'Pause':'Play'}</button><button onClick={reset}>Reset recipe</button></div>
   </>}
   {tab==='Motion'&&<>
    <label className="select">Primary deformation<select value={p.motionMode} onChange={e=>update({motionMode:e.currentTarget.value as DeformMode})}>{DEFORM_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="select">Secondary deformation<select value={p.motionSecondary} onChange={e=>update({motionSecondary:e.currentTarget.value as DeformMode})}>{DEFORM_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('motionBlend','Secondary blend',0,1)}{slider('deform','Deformation intensity',0,2)}{slider('motionFrequency','Spatial frequency',.5,3,.05)}{slider('motionCycles','Deformation cycles / loop',1,5,1)}{slider('motionPhase','Deformation phase',0,1)}
    <label className="select">Spatial choreography<select value={p.choreography} onChange={e=>update({choreography:e.currentTarget.value as Choreography})}>{CHOREOGRAPHIES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('choreographyAmount','Choreography intensity',0,1)}{slider('turns','Rotation turns / loop',0,4,1)}{slider('duration','Loop seconds',2,12,1)}
    <div className="buttons"><button onClick={()=>update({playing:!p.playing})}>{p.playing?'Pause':'Play'}</button><button onClick={()=>update({motionMode:'Still',motionBlend:0,choreography:'Suspended'})}>Still sculpture</button></div>
    <p className="note">All deformation and choreography cycles use the same seamless loop clock. Pendulum and Suspended ignore rotation turns.</p>
   </>}
   {tab==='Palette'&&<>
    <label className="select">Ink recipe<select value={p.palette} onChange={e=>{const i=Number(e.currentTarget.value);if(i>=0)update({palette:i,stops:[...PALETTES[i].stops]});}}>{PALETTES.map((a,i)=><option value={i} key={a.name}>{a.name}</option>)}<option value={-1}>Custom ink</option></select></label>
    <div className="swatches">{p.stops.map((hex,i)=><label key={i} title={hex}><input type="color" aria-label={'Color stop '+(i+1)} value={hex} onChange={e=>{const stops=[...p.stops] as SixStops;stops[i]=e.currentTarget.value;update({stops,palette:-1});}}/><small>{i+1}</small></label>)}</div>
    {slider('frequency','Palette frequency',.4,3)}{slider('phase','Phase offset',0,1)}{slider('cycles','Color cycles / loop',-4,4,1)}
    {slider('saturation','Saturation',0,1.8,.02)}{slider('contrast','Contrast',.5,1.7,.02)}{slider('brightness','Brightness',-.25,.25,.01)}
    <button onClick={()=>update({saturation:1,contrast:1,brightness:0})}>Reset color grade</button>
   </>}
   {tab==='Airbrush'&&<>
    <label className="select">Pigment texture<select value={p.pigmentMode} onChange={e=>{const mode=e.currentTarget.value as PigmentMode;update({pigmentMode:mode,pigmentMix:mode==='Original Powder'?0:(p.pigmentMix||.75)});}}>{PIGMENT_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('pigmentMix','Texture blend',0,1)}{slider('pigmentClump','Particle clustering',0,1)}{slider('pigmentAnisotropy','Directional spray',0,1)}{slider('diffusionMix','Soft / crisp blend',0,1)}
    {slider('blur','Diffusion radius',0,48,.5)}{slider('preDither','Pre-LUT stipple',0,.3,.005)}{slider('grain','Emulsion grain',0,.5,.005)}{slider('grainScale','Grain scale',.5,4,.1)}{slider('grainFPS','Grain boil FPS',6,30,1)}{slider('chroma','Chroma spread',0,8,.1)}{slider('fresnel','Fresnel power',.25,6,.05)}
   </>}
   {tab==='Optics'&&<>
    <label className="select">Optical dispersion<select value={p.opticalMode} onChange={e=>{const mode=e.currentTarget.value as OpticalMode;update({opticalMode:mode,opticalMix:mode==='Radial Dispersion'?0:(p.opticalMix||.75)});}}>{OPTICAL_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('opticalMix','Optical blend',0,1)}{slider('chroma','Spectral separation',0,8,.1)}{slider('opticalAngle','Prism / spray angle',0,1)}{slider('opticalFrequency','Optical frequency',.5,12,.1)}
    <label className="select">Sculpture ink field<select value={p.surfaceMode} onChange={e=>{const mode=e.currentTarget.value as SurfaceMode;update({surfaceMode:mode,surfaceAmount:mode==='Plain Scalar'?0:(p.surfaceAmount||.65)});}}>{SURFACE_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('surfaceAmount','Surface field strength',0,1)}{slider('surfaceFrequency','Surface scale',.5,10,.1)}
    <label className="select">Atmospheric field<select value={p.backgroundMode} onChange={e=>{const mode=e.currentTarget.value as BackgroundMode;update({backgroundMode:mode,backgroundMix:mode==='Original Atmosphere'?0:(p.backgroundMix||.8)});}}>{BACKGROUND_MODES.map(x=><option key={x}>{x}</option>)}</select></label>
    {slider('backgroundMix','Atmosphere blend',0,1)}{slider('backgroundFrequency','Atmosphere scale',.5,6,.1)}
    <button onClick={()=>update({opticalMode:'Radial Dispersion',opticalMix:0,opticalAngle:0,opticalFrequency:3,surfaceMode:'Plain Scalar',surfaceAmount:0,surfaceFrequency:3,backgroundMode:'Original Atmosphere',backgroundMix:0,backgroundFrequency:2})}>Original optical field</button>
   </>}
   {tab==='Export'&&<>
    <label className="select">Canvas aspect<select value={p.aspect} onChange={e=>update({aspect:e.currentTarget.value as Aspect})}>{ASPECTS.map(a=><option key={a}>{a}</option>)}</select></label>
    <div className="buttons"><button onClick={png}>PNG snapshot</button><button onClick={webm} disabled={!supported}>WebM loop</button></div>
    <p className="note">{supported?'30 fps · one loop · keep this page visible during recording.':'This browser cannot encode WebM through MediaRecorder. PNG is available.'}</p>
   </>}
  </fieldset>
  {busy&&<progress max={1} value={progress} aria-label="Recording progress"/>}
  {message&&<p className="note" role="status">{message}</p>}
  <footer>16-bit scalar <i/> Oklab ink <i/> analog boil</footer>
 </aside>;
}
