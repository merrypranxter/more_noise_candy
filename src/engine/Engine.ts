import * as T from 'three';
import { createForm,disposeForm } from './Forms';
import { isHybridForm } from './HybridForms';
import { mutateGeometry } from './GeometryGenes';
import { prepareMotionForm,motionIndex,choreograph } from './Motion';
import { PIGMENT_MODES,OPTICAL_MODES,SURFACE_MODES,BACKGROUND_MODES } from './Pigment';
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
  const p=this.params,u=this.post.uniforms;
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
  this.renderer.render(this.bgScene,this.flatCamera);this.renderer.clearDepth();this.renderer.render(this.meshScene,this.camera);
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
  disposeForm(this.form);this.quad.dispose();this.bg.dispose();this.mesh.dispose();this.post.dispose();this.target.dispose();this.renderer.dispose();this.canvas.remove();
 }
}
