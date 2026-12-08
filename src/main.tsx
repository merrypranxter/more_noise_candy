import { useEffect,useRef,useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Engine } from './engine/Engine';
import { freshParams,type Params } from './state/params';
import { randomPatch,newSeed,type Action,type Group } from './state/Randomize';
import { cloneParams,sameParams,restoreSession,saveSession,downloadRecipe,decodeRecipe } from './state/Recipes';
import { ControlDeck } from './ui/ControlDeck';
import { exportLoop,snapshot,mp4Available,type ExportFormat,type ExportOptions } from './export/Recorder';
import './style.css';
const HISTORY_LIMIT=64;
function App(){
 const host=useRef<HTMLDivElement>(null),engine=useRef<Engine|null>(null);
 const [session]=useState(restoreSession);
 const [params,setParams]=useState(session.params),current=useRef(params);
 const [locks,setLocks]=useState(session.locks);
 const [hidden,setHidden]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[storageOK,setStorageOK]=useState(true);
 const [historyVersion,bumpHistory]=useState(0);
 const undoStack=useRef<Params[]>([]),redoStack=useRef<Params[]>([]);
 const lastEdit=useRef({key:'',at:0});
 const busyRef=useRef(false),exportAbort=useRef<AbortController|null>(null);
 useEffect(()=>{
  if(!host.current)return;
  try{
   const initial=freshParams();engine.current=new Engine(host.current,initial,setError);
   if(!sameParams(initial,current.current)){
    try{engine.current.setParams(current.current);}catch(e){current.current=initial;setParams(initial);setMessage('Saved recipe could not be restored: '+String(e));}
   }
  }catch(e){setError(String(e));}
  return ()=>{exportAbort.current?.abort();engine.current?.dispose();engine.current=null;};
 },[]);
 useEffect(()=>{const timer=window.setTimeout(()=>setStorageOK(saveSession(params,locks)),180);
  const flush=()=>{saveSession(current.current,locks);};
  window.addEventListener('pagehide',flush);return ()=>{window.clearTimeout(timer);window.removeEventListener('pagehide',flush);};
 },[params,locks]);
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{if(e.key.toLowerCase()==='h'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLSelectElement))setHidden(v=>!v);};
  window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
 },[]);
 function apply(next:Params):boolean{
  if(busyRef.current)return false;
  try{engine.current?.setParams(next);current.current=next;setParams(next);setMessage('');return true;}catch(e){setMessage(String(e));return false;}
 }
 function update(patch:Partial<Params>,atomic=false){
  if(busyRef.current)return;
  const old=current.current,next={...old,...patch};
  if(sameParams(old,next))return;
  if(!apply(next))return;
  const key=Object.keys(patch).sort().join(','),now=Date.now();
  const coalesce=!atomic&&key===lastEdit.current.key&&now-lastEdit.current.at<420&&redoStack.current.length===0;
  if(!coalesce){undoStack.current.push(cloneParams(old));if(undoStack.current.length>HISTORY_LIMIT)undoStack.current.shift();}
  redoStack.current=[];lastEdit.current=atomic?{key:'',at:0}:{key,at:now};bumpHistory(v=>v+1);
 }
 function history(direction:'undo'|'redo'){
  if(busyRef.current)return;
  const from=direction==='undo'?undoStack.current:redoStack.current,to=direction==='undo'?redoStack.current:undoStack.current;
  const target=from[from.length-1];if(!target)return;
  const old=cloneParams(current.current);
  if(!apply(cloneParams(target)))return;
  from.pop();to.push(old);if(to.length>HISTORY_LIMIT)to.shift();lastEdit.current={key:'',at:0};bumpHistory(v=>v+1);
 }
 function randomize(action:Action){
  if(busyRef.current)return;
  const patch=randomPatch(current.current,action,locks,newSeed());
  if(!Object.keys(patch).length){setMessage('That category is locked. Unlock it to randomize.');return;}
  update(patch,true);
 }
 function toggleLock(group:Group){if(!busyRef.current)setLocks(old=>({...old,[group]:!old[group]}));}
 async function load(file:File){
  if(busyRef.current)return;
  try{if(file.size>200000)throw new Error('Recipe exceeds 200 KB.');const next=decodeRecipe(await file.text());if(!busyRef.current)update(next,true);}catch(e){setMessage(String(e));}
 }
 async function png(){if(!engine.current||busyRef.current)return;try{await snapshot(engine.current);setMessage('PNG download requested.');}catch(e){setMessage(String(e));}}
 async function animate(format:ExportFormat,options:ExportOptions){
  if(!engine.current||busyRef.current)return;
  const controller=new AbortController();exportAbort.current=controller;
  busyRef.current=true;setBusy(true);setProgress(0);setMessage('Encoding one '+current.current.duration+'-second '+format.toUpperCase()+' loop…');
  try{await exportLoop(engine.current,format,current.current.duration,options,setProgress,controller.signal);setMessage(format.toUpperCase()+' download requested.');}
  catch(e){setMessage(String(e));}
  finally{exportAbort.current=null;busyRef.current=false;setBusy(false);}
 }
 return <main><div ref={host} className="viewport" aria-label="Generative art canvas"/>
 {error&&<div className="error" role="alert"><strong>Renderer unavailable</strong><pre>{error}</pre><button onClick={()=>location.reload()}>Reload</button></div>}
 {!hidden?<ControlDeck params={params} update={update} hide={()=>setHidden(true)} reset={()=>{if(window.confirm('Start a new design and reset the current recipe?'))update(freshParams(),true);}} png={png} animate={animate} mp4Supported={mp4Available()} cancelExport={()=>exportAbort.current?.abort()} busy={busy} progress={progress} message={message} randomize={randomize} locks={locks} toggleLock={toggleLock} undo={()=>history('undo')} redo={()=>history('redo')} canUndo={historyVersion>=0&&undoStack.current.length>0} canRedo={redoStack.current.length>0} saveRecipe={()=>downloadRecipe(current.current)} loadRecipe={load} storageOK={storageOK}/>:<button className="reveal" onClick={()=>setHidden(false)} aria-label="Show studio controls">✳ Studio{busy?' · REC':''}</button>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
