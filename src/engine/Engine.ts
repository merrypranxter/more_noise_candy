import * as T from 'three';
import { createForm,disposeForm } from './Forms';
import { isHybridForm } from './HybridForms';
import { mutateGeometry } from './GeometryGenes';
import { prepareMotionForm,motionIndex,choreograph } from './Motion';
import { PIGMENT_MODES,OPTICAL_MODES,SURFACE_MODES,BACKGROUND_MODES } from './Pigment';
import { STRATA_FAMILIES,STRATA_COUPLINGS } from './Strata';
import strataModule from '../shaders/strataField.glsl?raw';
import strataFull from '../shaders/strataFull.frag.glsl?raw';
import strataSkin from '../shaders/strataSkin.frag.glsl?raw';
import type { Params } from '../state/params';
import fullVert from '../shaders/fullscreen.vert.glsl?raw';
import bgFrag from '../shaders/scalarBg.frag.glsl?raw';
import meshVert from '../shaders/scalarMesh.vert.glsl?raw';
import meshFrag from '../shaders/scalarMesh.frag.glsl?raw';
import postFrag from '../shaders/coloramaPost.frag.glsl?raw';

const uniform=(value:unknown)=>({value});
export class Engine {
 readonly renderer:T.WebGLRenderer;
 readonly target:T.WebGLRenderTarget;
 private readonly bgScene=new T.Scene();
 private readonly meshScene=new T.Scene();
 private readonly postScene=new T.Scene();
 private readonly flatCamera=new T.Camera();
 private readonly camera=new T.PerspectiveCamera(40,1,.1,30);
 private readonly quad=new T.PlaneGeometry(2,2);
 private readonly bg:T.ShaderMaterial;
 private readonly mesh:T.ShaderMaterial;
 private readonly post:T.ShaderMaterial;
 private readonly strataBg:T.ShaderMaterial;
 private readonly strataMesh:T.ShaderMaterial;
 private readonly strataScene=new T.Scene();
 private form:T.Group;
 private params:Params;
 private observer:ResizeObserver;
 private raf=0;
 private last=0;
 private phase=0;
 private recording=false;
 private dead=false;
 private host:HTMLElement;
 constructor(host:HTMLElement,params:Params, onError:(message:string)=>void){
  this.host=host;this.params=params;
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  if(!gl)throw new Error('WebGL2 is unavailable on this device.');
  if(!gl.getExtension('EXT_color_buffer_float'))throw new Error('Half-float color rendering is unavailable. No 8-bit fallback is used.');
  this.renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false,preserveDrawingBuffer:true});
  this.renderer.toneMapping=T.NoToneMapping;
  this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.autoClear=false;
  this.renderer.debug.onShaderError=(context,program,vs,fs)=>{
   onError([context.getProgramInfoLog(program),context.getShaderInfoLog(vs),context.getShaderInfoLog(fs)].filter(Boolean).join('\n'));
  };
  this.target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false,generateMipmaps:false});
  this.target.texture.colorSpace=T.NoColorSpace;
  const fullscreen: T.ShaderMaterialParameters={glslVersion:T.GLSL3,vertexShader:fullVert,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending};
  this.bg=new T.ShaderMaterial({...fullscreen,fragmentShader:bgFrag,uniforms:{uLoopProgress:uniform(0),uAspect:uniform(1),uBackgroundMode:uniform(0),uBackgroundMix:uniform(0),uBackgroundFrequency:uniform(2)}});
  this.mesh=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:meshVert,fragmentShader:meshFrag,toneMapped:false,side:T.DoubleSide,uniforms:{uLoopProgress:uniform(0),uDeform:uniform(0),uFresnelPower:uniform(2),uMotionMode:uniform(1),uMotionSecondary:uniform(2),uMotionBlend:uniform(0),uMotionCycles:uniform(1),uMotionFrequency:uniform(1),uMotionPhase:uniform(0),uSurfaceMode:uniform(0),uSurfaceAmount:uniform(0),uSurfaceFrequency:uniform(3)}});
  const strataUniforms={u_engine:uniform(0),u_breedEngine:uniform(0),u_breedMode:uniform(0),u_breedEnabled:uniform(0),u_breedView:uniform(0),u_density:uniform(0),u_warp:uniform(0),u_twist:uniform(0),u_detail:uniform(0),u_symmetry:uniform(0),u_motion:uniform(0),u_offset:uniform(0),u_breedStrength:uniform(0),u_breedScale:uniform(0),u_breedAngle:uniform(0),u_breedPhase:uniform(0),u_breedCycles:uniform(0),u_breedDensity:uniform(0),u_breedWarp:uniform(0),u_breedTwist:uniform(0),u_breedDetail:uniform(0),u_breedSymmetry:uniform(0),u_breedMotion:uniform(0),u_strataLayers:uniform(0),u_strataCut:uniform(0),u_strataTilt:uniform(0),u_strataFold:uniform(0),u_strataDeposition:uniform(0),u_strataFault:uniform(0),u_strataFlow:uniform(0),u_strataSpin:uniform(0),u_strataSweep:uniform(0),u_strataSeed:uniform(0),u_strataGrowth:uniform(0),u_strataCompression:uniform(0),u_strataErosion:uniform(0),u_strataSlip:uniform(0),u_strataErodeLevel:uniform(0),u_strataTempo:uniform(0),uStrataZoom:uniform(0),uStrataRelief:uniform(0),uStrataSharpness:uniform(0),uStrataMix:uniform(0)};
  this.strataBg=new T.ShaderMaterial({...fullscreen,fragmentShader:strataFull.replace('/* STRATA_MODULE */',strataModule),uniforms:{...strataUniforms,uLoopProgress:this.bg.uniforms.uLoopProgress,uAspect:this.bg.uniforms.uAspect}});
  this.strataMesh=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:meshVert,fragmentShader:strataSkin.replace('/* STRATA_MODULE */',strataModule),toneMapped:false,side:T.DoubleSide,uniforms:{...this.mesh.uniforms,...strataUniforms}});
  this.strataScene.add(new T.Mesh(this.quad,this.strataBg));
  this.post=new T.ShaderMaterial({...fullscreen,fragmentShader:postFrag,uniforms:{
   uSceneTex:uniform(this.target.texture),uResolution:uniform(new T.Vector2(1,1)),uPixelRatio:uniform(1),uLoopProgress:uniform(0),uTotalBoilFrames:uniform(90),
   uBlurRadius:uniform(0),uGrainScale:uniform(1),uPreDither:uniform(0),uPostGrain:uniform(0),uChromaSpread:uniform(0),uPaletteFreq:uniform(1),uPalettePhase:uniform(0),uPalette:uniform(Array.from({length:6},()=>new T.Vector3())),
   uPigmentMode:uniform(0),uPigmentMix:uniform(0),uDiffusionMix:uniform(.82),uPigmentClump:uniform(.6),uPigmentAnisotropy:uniform(0),
   uOpticalMode:uniform(0),uOpticalMix:uniform(0),uOpticalAngle:uniform(0),uOpticalFrequency:uniform(3),
   uSaturation:uniform(1),uContrast:uniform(1),uBrightness:uniform(0)
  }});
  this.bgScene.add(new T.Mesh(this.quad,this.bg));this.postScene.add(new T.Mesh(this.quad,this.post));
  this.form=this.buildForm(params);this.meshScene.add(this.form);
  host.append(canvas);
  canvas.addEventListener('webglcontextlost',this.contextLost);
  this.onError=onError;
  this.observer=new ResizeObserver(()=>{if(!this.recording&&!this.dead){this.resize();this.render(this.phase);}});
  this.resize();
  this.renderer.setRenderTarget(this.target);
  const status=gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  this.renderer.setRenderTarget(null);
  if(status!==gl.FRAMEBUFFER_COMPLETE){this.dispose();throw new Error('Half-float framebuffer incomplete: '+status);}
  this.applyParams();this.render(0);this.observer.observe(host);this.raf=requestAnimationFrame(this.tick);
 }
 private onError:(message:string)=>void=()=>{};
 private contextLost=(event:Event)=>{event.preventDefault();this.onError('GPU context lost. Reload the studio to restart the renderer.');};
 get canvas(){return this.renderer.domElement;}
 get progress(){return this.phase;}
 setParams(next:Params){
  const old=this.params;
  const changed=old.form!==next.form||old.geometrySeed!==next.geometrySeed||(next.geometrySeed!==0&&old.geometryVariation!==next.geometryVariation)||(isHybridForm(next.form)&&(old.hybridSeed!==next.hybridSeed||old.hybridStrength!==next.hybridStrength));
  if(changed){
   const candidate=this.buildForm(next);
   const previous=this.form;this.form=candidate;this.meshScene.add(candidate);this.meshScene.remove(previous);disposeForm(previous);
  }
  this.params=next;
  if(old.aspect!==next.aspect&&!this.recording)this.resize();
  this.applyParams();if(!this.recording)this.render(this.phase);
 }
 private buildForm(p:Params):T.Group{
  const root=createForm(p.form,this.mesh,p.hybridSeed,p.hybridStrength);
  try{return mutateGeometry(prepareMotionForm(root),p.geometrySeed,p.geometryVariation);}catch(error){disposeForm(root);throw error;}
 }
 private applyParams(){
  const p=this.params,u=this.post.uniforms,su=this.strataBg.uniforms;
  su.u_engine.value=STRATA_FAMILIES.indexOf(p.strataA);
  su.u_breedEngine.value=STRATA_FAMILIES.indexOf(p.strataB);
  su.u_breedMode.value=STRATA_COUPLINGS.indexOf(p.strataCoupling);
  su.u_breedEnabled.value=p.strataStrength>0?1:0;
  su.u_breedView.value=0;
  su.u_density.value=p.strataDensity;
  su.u_warp.value=p.strataWarp;
  su.u_twist.value=p.strataTwist;
  su.u_detail.value=p.strataDetail;
  su.u_symmetry.value=p.strataSymmetry;
  su.u_motion.value=p.strataMotion;
  su.u_offset.value=0;
  su.u_breedStrength.value=p.strataStrength;
  su.u_breedScale.value=p.strataBScale;
  su.u_breedAngle.value=p.strataBAngle;
  su.u_breedPhase.value=p.strataBPhase;
  su.u_breedCycles.value=p.strataBCycles;
  su.u_breedDensity.value=p.strataBDensity;
  su.u_breedWarp.value=p.strataBWarp;
  su.u_breedTwist.value=p.strataBTwist;
  su.u_breedDetail.value=p.strataBDetail;
  su.u_breedSymmetry.value=p.strataBSymmetry;
  su.u_breedMotion.value=p.strataBMotion;
  su.u_strataLayers.value=p.strataLayers;
  su.u_strataCut.value=p.strataCut;
  su.u_strataTilt.value=p.strataTilt;
  su.u_strataFold.value=p.strataFold;
  su.u_strataDeposition.value=p.strataDeposition;
  su.u_strataFault.value=.75;
  su.u_strataFlow.value=.65;
  su.u_strataSpin.value=12;
  su.u_strataSweep.value=.6;
  su.u_strataSeed.value=p.strataSeed;
  su.u_strataGrowth.value=p.strataGrowth;
  su.u_strataCompression.value=p.strataCompression;
  su.u_strataErosion.value=p.strataErosion;
  su.u_strataSlip.value=p.strataSlip;
  su.u_strataErodeLevel.value=2;
  su.u_strataTempo.value=p.strataTempo;
  su.uStrataZoom.value=p.strataZoom;
  su.uStrataRelief.value=p.strataRelief;
  su.uStrataSharpness.value=p.strataSharpness;
  su.uStrataMix.value=p.strataMix;
  const material=p.strataPlacement==='Strata Skin'?this.strataMesh:this.mesh;
  this.form.traverse(o=>{if(o instanceof T.Mesh)o.material=material;});
  const mu=this.mesh.uniforms;
  mu.uDeform.value=p.deform;mu.uFresnelPower.value=p.fresnel;
  mu.uMotionMode.value=motionIndex(p.motionMode);mu.uMotionSecondary.value=motionIndex(p.motionSecondary);
  mu.uMotionBlend.value=p.motionBlend;mu.uMotionCycles.value=Math.round(p.motionCycles);mu.uMotionFrequency.value=p.motionFrequency;mu.uMotionPhase.value=p.motionPhase;
  u.uTotalBoilFrames.value=Math.max(1,Math.round(p.duration*p.grainFPS));
  u.uBlurRadius.value=p.blur;u.uGrainScale.value=p.grainScale;u.uPreDither.value=p.preDither;u.uPostGrain.value=p.grain;u.uChromaSpread.value=p.chroma;u.uPaletteFreq.value=p.frequency;
  mu.uSurfaceMode.value=SURFACE_MODES.indexOf(p.surfaceMode);mu.uSurfaceAmount.value=p.surfaceAmount;mu.uSurfaceFrequency.value=p.surfaceFrequency;
  const bu=this.bg.uniforms;bu.uBackgroundMode.value=BACKGROUND_MODES.indexOf(p.backgroundMode);bu.uBackgroundMix.value=p.backgroundMix;bu.uBackgroundFrequency.value=p.backgroundFrequency;
  u.uPigmentMode.value=PIGMENT_MODES.indexOf(p.pigmentMode);u.uPigmentMix.value=p.pigmentMix;u.uDiffusionMix.value=p.diffusionMix;u.uPigmentClump.value=p.pigmentClump;u.uPigmentAnisotropy.value=p.pigmentAnisotropy;
  u.uOpticalMode.value=OPTICAL_MODES.indexOf(p.opticalMode);u.uOpticalMix.value=p.opticalMix;u.uOpticalAngle.value=p.opticalAngle;u.uOpticalFrequency.value=p.opticalFrequency;
  u.uSaturation.value=p.saturation;u.uContrast.value=p.contrast;u.uBrightness.value=p.brightness;
  const colors=u.uPalette.value as T.Vector3[];
  p.stops.forEach((hex,i)=>{const n=parseInt(hex.slice(1),16);colors[i].set(((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255);});
 }
 private resize(){
  let w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);
  const ratios={'1:1':1,'9:16':9/16,'16:9':16/9,Full:w/h};
  const a=ratios[this.params.aspect];
  if(w/h>a)w=h*a;else h=w/a;
  w=Math.max(1,Math.floor(w));h=Math.max(1,Math.floor(h));
  const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(2200000/(w*h)),this.renderer.capabilities.maxTextureSize/Math.max(w,h));
  this.renderer.setPixelRatio(dpr);this.renderer.setSize(w,h);
  const size=this.renderer.getDrawingBufferSize(new T.Vector2());
  this.target.setSize(size.x,size.y);this.post.uniforms.uResolution.value.copy(size);
  this.post.uniforms.uPixelRatio.value=dpr;this.bg.uniforms.uAspect.value=w/h;
  this.camera.aspect=w/h;this.camera.position.set(0,0,6.0/Math.min(1,w/h));this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();
 }
 render(progress:number){
  if(this.dead||this.renderer.getContext().isContextLost())return;
  const t=((progress%1)+1)%1,p=this.params;
  this.bg.uniforms.uLoopProgress.value=t;this.mesh.uniforms.uLoopProgress.value=t;this.post.uniforms.uLoopProgress.value=t;
  this.post.uniforms.uPalettePhase.value=((p.phase+t*p.cycles)%1+1)%1;
  choreograph(this.form,t,p);
  this.renderer.setRenderTarget(this.target);this.renderer.clear(true,true,true);
  const relief=p.strataPlacement==='Strata Relief'||p.strataPlacement==='Strata + Sculpture';
  this.renderer.render(relief?this.strataScene:this.bgScene,this.flatCamera);
  if(p.strataPlacement!=='Strata Relief'){this.renderer.clearDepth();this.renderer.render(this.meshScene,this.camera);}
  this.renderer.setRenderTarget(null);this.renderer.clear(true,true,true);this.renderer.render(this.postScene,this.flatCamera);
 }
 private tick=(now:number)=>{
  if(this.dead)return;
  const elapsed=this.last?(now-this.last)/1000:0;this.last=now;
  if(!this.recording&&this.params.playing){this.phase=(this.phase+elapsed/this.params.duration)%1;this.render(this.phase);}
  this.raf=requestAnimationFrame(this.tick);
 };
 beginCapture(width?:number,height?:number){
  if(this.recording)throw new Error('Already recording.');this.recording=true;
  try{
   if(width!==undefined&&height!==undefined){
    if(width>this.renderer.capabilities.maxTextureSize||height>this.renderer.capabilities.maxTextureSize)throw new Error('Export size exceeds GPU limits.');
    // Keep CSS preview dimensions while changing physical render resolution.
    const cssWidth=Math.max(1,this.canvas.clientWidth),cssHeight=Math.max(1,this.canvas.clientHeight);
    this.renderer.setPixelRatio(1);this.renderer.setSize(width,height,false);this.target.setSize(width,height);
    this.post.uniforms.uResolution.value.set(width,height);
    this.post.uniforms.uPixelRatio.value=Math.max(width/cssWidth,height/cssHeight);
    const aspect=width/height;this.bg.uniforms.uAspect.value=aspect;this.camera.aspect=aspect;
    this.camera.position.set(0,0,6.0/Math.min(1,aspect));this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();
   }
   this.render(0);
  }catch(error){this.endCapture();throw error;}
 }
 endCapture(){if(this.dead)return;this.recording=false;this.resize();this.render(this.phase);}
 dispose(){
  this.dead=true;cancelAnimationFrame(this.raf);this.observer.disconnect();
  this.canvas.removeEventListener('webglcontextlost',this.contextLost);
  disposeForm(this.form);this.quad.dispose();this.bg.dispose();this.mesh.dispose();this.post.dispose();this.strataBg.dispose();this.strataMesh.dispose();this.target.dispose();this.renderer.dispose();this.canvas.remove();
 }
}
