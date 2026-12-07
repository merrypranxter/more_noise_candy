import type { Engine } from '../engine/Engine';
function download(blob:Blob,extension:string){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='more-noise-candy-'+Date.now()+'.'+extension;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export function snapshot(engine:Engine):Promise<void>{
 engine.render(engine.progress);
 return new Promise((resolve,reject)=>engine.canvas.toBlob(b=>{if(!b){reject(new Error('PNG capture failed.'));return;}download(b,'png');resolve();},'image/png'));
}
const TYPES=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
export function webmType():string|undefined{
 if(typeof MediaRecorder==='undefined'||typeof HTMLCanvasElement.prototype.captureStream!=='function')return undefined;
 return TYPES.find(t=>MediaRecorder.isTypeSupported(t));
}
export async function recordLoop(engine:Engine,duration:number,onProgress:(value:number)=>void):Promise<void>{
 const mimeType=webmType();if(!mimeType)throw new Error('WebM recording is not supported by this browser. PNG remains available.');
 if(document.hidden)throw new Error('Keep the studio visible while recording.');
 const count=Math.max(1,Math.round(duration*30)),interval=duration*1000/count;
 let stream:MediaStream|undefined, recorder:MediaRecorder|undefined,timer:number|undefined;
 let removeVisibility=()=>{};
 engine.beginCapture();
 try{
  stream=engine.canvas.captureStream(0);
  let track=stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
  const manual=typeof track.requestFrame==='function';
  if(!manual){stream.getTracks().forEach(t=>t.stop());stream=engine.canvas.captureStream(count/duration);track=stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;}
  const r=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:10000000});recorder=r;
  const chunks:Blob[]=[];
  await new Promise<void>((resolve,reject)=>{
   let failed=false;
   const fail=(reason:string)=>{if(failed)return;failed=true;if(timer!==undefined)clearTimeout(timer);reject(new Error(reason));};
   const visibility=()=>{if(document.hidden)fail('Recording interrupted: keep the page in the foreground.');};
   document.addEventListener('visibilitychange',visibility);removeVisibility=()=>document.removeEventListener('visibilitychange',visibility);
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   r.onerror=()=>fail('Browser video encoder failed.');
   r.onstop=()=>resolve();
   r.onstart=()=>{
    if(failed)return;
    const start=performance.now();let frame=0;
    const step=()=>{
     if(failed)return;
     if(engine.renderer.getContext().isContextLost()){fail('GPU context lost while recording.');return;}
     if(frame===count){r.stop();return;}
     if(performance.now()-start-frame*interval>interval*2){fail('Rendering fell behind the recording clock. Use a smaller aspect or lower display resolution.');return;}
     engine.render(frame/count);
     if(manual)track.requestFrame();
     frame++;onProgress(frame/count);
     timer=window.setTimeout(step,Math.max(0,start+frame*interval-performance.now()));
    };step();
   };
   r.start();
  });
  const blob=new Blob(chunks,{type:'video/webm'});if(!blob.size)throw new Error('Encoder produced an empty file.');
  download(blob,'webm');
 }finally{
  if(timer!==undefined)clearTimeout(timer);
  removeVisibility();
  if(recorder&&recorder.state!=='inactive')recorder.stop();
  stream?.getTracks().forEach(t=>t.stop());engine.endCapture();
 }
}
