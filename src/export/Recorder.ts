import type { Engine } from '../engine/Engine';

export type ExportFormat='mp4'|'gif';
export type ExportOptions={longEdge:number;gifFPS:10|20|25};
export const MP4_SIZES=[720,1080,1440,1920] as const;
export const GIF_SIZES=[360,540,720,1080] as const;
const LIMIT_BYTES=96*1024*1024;
const yieldUI=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
function download(blob:Blob,extension:string){
 if(!blob.size)throw new Error('Encoder produced an empty file.');
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='more-noise-candy-'+Date.now()+'.'+extension;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export function snapshot(engine:Engine):Promise<void>{
 engine.render(engine.progress);
 return new Promise((resolve,reject)=>engine.canvas.toBlob(b=>{
  if(!b){reject(new Error('PNG capture failed.'));return;}
  try{download(b,'png');resolve();}catch(e){reject(e);}
 },'image/png'));
}
export function mp4Available():boolean{
 return typeof VideoEncoder!=='undefined'&&typeof VideoFrame!=='undefined';
}
function check(engine:Engine,signal:AbortSignal){
 if(signal.aborted)throw new Error('Export cancelled. No incomplete file saved.');
 if(document.hidden)throw new Error('Export interrupted: keep the studio visible.');
 if(engine.renderer.getContext().isContextLost())throw new Error('GPU context lost during export. Try a smaller size.');
}
function dimensions(engine:Engine,edge:number){
 const c=engine.canvas,a=c.width/c.height;
 const even=(x:number)=>Math.max(2,Math.round(x/2)*2);
 return a>=1?{width:even(edge),height:even(edge/a)}:{width:even(edge*a),height:even(edge)};
}
async function avcConfig(width:number,height:number):Promise<VideoEncoderConfig>{
 if(!mp4Available())throw new Error('H.264 WebCodecs is unavailable in this browser. GIF export is available.');
 const bitrate=Math.min(24000000,Math.max(4000000,Math.round(width*height*30*.34)));
 // Constrained Baseline, level 4.2 or 4.0/3.1 for devices with narrower support.
 // AVC (length-prefixed NALs) is required by the MP4 container.
 for(const codec of ['avc1.42E02A','avc1.42E028','avc1.42E01F']){
  const cfg:VideoEncoderConfig={codec,width,height,bitrate,framerate:30,
   latencyMode:'quality',hardwareAcceleration:'no-preference',avc:{format:'avc'}};
  try{const support=await VideoEncoder.isConfigSupported(cfg);if(support.supported)return cfg;}catch{/* try the next profile level */}
 }
 throw new Error('This device cannot encode H.264 at the chosen size. Try 720 or 1080 px.');
}
async function encodeMP4(engine:Engine,duration:number,width:number,height:number,onProgress:(v:number)=>void,signal:AbortSignal):Promise<Blob>{
 const config=await avcConfig(width,height);
 check(engine,signal);
 const {Muxer,ArrayBufferTarget}=await import('mp4-muxer');
 const target=new ArrayBufferTarget(),muxer=new Muxer({target,video:{codec:'avc',width,height,frameRate:30},fastStart:'in-memory'});
 const count=Math.round(duration*30),timestamps=new Set<number>();
 const expected=new Map<number,number>();let failure:Error|undefined,bytes=0;
 for(let i=0;i<count;i++)expected.set(Math.round(i*1e6/30),Math.round((i+1)*1e6/30)-Math.round(i*1e6/30));
 const encoder=new VideoEncoder({
  output:(chunk,meta)=>{
   if(failure)return;
   try{
    if(!expected.has(chunk.timestamp)||timestamps.has(chunk.timestamp))throw new Error('Encoder retimed or duplicated a frame.');
    timestamps.add(chunk.timestamp);bytes+=chunk.byteLength;
    if(bytes>LIMIT_BYTES)throw new Error('MP4 exceeded the mobile memory budget. Choose a smaller size.');
    muxer.addVideoChunk(chunk,meta);
   }catch(e){failure=e instanceof Error?e:new Error(String(e));}
  },
  error:e=>{failure=new Error('H.264 encoder: '+e.message);}
 });
 const verify=()=>{check(engine,signal);if(failure)throw failure;};
 try{
  encoder.configure(config);
  for(let i=0;i<count;i++){
   verify();
   // Limit outstanding raw frames. If hardware stalls, fail rather than spin forever.
   const start=performance.now();
   while(encoder.encodeQueueSize>=3){verify();if(performance.now()-start>20000)throw new Error('H.264 encoder stalled. Try a smaller size.');await new Promise<void>(r=>setTimeout(r,10));}
   engine.render(i/count);verify();
   const timestamp=Math.round(i*1e6/30);
   const frame=new VideoFrame(engine.canvas,{timestamp,duration:expected.get(timestamp)!});
   try{encoder.encode(frame,{keyFrame:i%30===0});}finally{frame.close();}
   if(i%3===0||i===count-1)onProgress(.94*(i+1)/count);
   await yieldUI();
  }
  verify();await encoder.flush();verify();
  if(timestamps.size!==count)throw new Error('Encoder dropped frames ('+timestamps.size+'/'+count+'). No incomplete file saved.');
  onProgress(.97);muxer.finalize();
  if(!target.buffer?.byteLength)throw new Error('MP4 muxing failed.');
  return new Blob([target.buffer],{type:'video/mp4'});
 }finally{if(encoder.state!=='closed')encoder.close();}
}
async function encodeGIF(engine:Engine,duration:number,width:number,height:number,fps:number,onProgress:(v:number)=>void,signal:AbortSignal):Promise<Blob>{
 const {GIFEncoder,quantize,applyPalette}=await import('gifenc');
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 if(!ctx)throw new Error('GIF readback canvas is unavailable.');
 const gif=GIFEncoder(),count=Math.round(duration*fps);
 try{
  for(let i=0;i<count;i++){
   check(engine,signal);engine.render(i/count);check(engine,signal);
   ctx.drawImage(engine.canvas,0,0,width,height);
   const data=ctx.getImageData(0,0,width,height).data;
   // Per-frame local color tables preserve the changing Colorama pigment.
   // rgb444 limits the quantizer's working set for noisy artwork on mobile.
   const palette=quantize(data,256,{format:'rgb444'});
   const index=applyPalette(data,palette,'rgb444');
   const delay=(Math.round((i+1)*100/fps)-Math.round(i*100/fps))*10;
   gif.writeFrame(index,width,height,{palette,delay,repeat:0});
   if(gif.bytesView().byteLength>LIMIT_BYTES)throw new Error('GIF exceeded the mobile memory budget. Choose a smaller size or frame rate.');
   if(i%2===0||i===count-1)onProgress(.97*(i+1)/count);
   await yieldUI();
  }
  check(engine,signal);gif.finish();
  const bytes=gif.bytes();
  if(!bytes.length)throw new Error('GIF encoder produced no data.');
  return new Blob([bytes],{type:'image/gif'});
 }finally{canvas.width=1;canvas.height=1;}
}
export async function exportLoop(engine:Engine,format:ExportFormat,duration:number,options:ExportOptions,onProgress:(v:number)=>void,signal:AbortSignal):Promise<void>{
 check(engine,signal);
 if(!Number.isInteger(duration)||duration<2||duration>12)throw new Error('Invalid loop duration.');
 const allowed:readonly number[]=format==='mp4'?MP4_SIZES:GIF_SIZES;
 if(!allowed.includes(options.longEdge))throw new Error('Invalid export size.');
 const {width,height}=dimensions(engine,options.longEdge);
 // Large square animations are particularly memory-heavy on mobile.
 if(width*height>3700000)throw new Error('Export exceeds the pixel budget.');
 if(format==='gif'&&![10,20,25].includes(options.gifFPS))throw new Error('Invalid GIF frame rate.');
 engine.beginCapture(width,height);
 try{
  const blob=format==='mp4'?await encodeMP4(engine,duration,width,height,onProgress,signal):await encodeGIF(engine,duration,width,height,options.gifFPS,onProgress,signal);
  check(engine,signal);download(blob,format);onProgress(1);
 }finally{engine.endCapture();}
}
