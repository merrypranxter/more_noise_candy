import { useEffect,useRef,useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Engine } from './engine/Engine';
import { freshParams,type Params } from './state/params';
import { ControlDeck } from './ui/ControlDeck';
import { recordLoop,snapshot,webmType } from './export/Recorder';
import './style.css';
function App(){
 const host=useRef<HTMLDivElement>(null),engine=useRef<Engine|null>(null);
 const [params,setParams]=useState(freshParams),current=useRef(params);
 const [hidden,setHidden]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState(0);
 const busyRef=useRef(false);
 useEffect(()=>{
  if(!host.current)return;
  try{engine.current=new Engine(host.current,current.current,setError);}catch(e){setError(String(e));}
  return ()=>{engine.current?.dispose();engine.current=null;};
 },[]);
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{if(e.key.toLowerCase()==='h'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLSelectElement))setHidden(v=>!v);};
  window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
 },[]);
 function update(patch:Partial<Params>){
  if(busyRef.current)return;const next={...current.current,...patch};
  try{engine.current?.setParams(next);current.current=next;setParams(next);setMessage('');}catch(e){setMessage(String(e));}
 }
 async function png(){if(!engine.current||busyRef.current)return;try{await snapshot(engine.current);setMessage('PNG download requested.');}catch(e){setMessage(String(e));}}
 async function webm(){
  if(!engine.current||busyRef.current)return;
  busyRef.current=true;setBusy(true);setProgress(0);setMessage('Recording one cycle…');
  try{await recordLoop(engine.current,current.current.duration,setProgress);setMessage('WebM download requested.');}
  catch(e){setMessage(String(e));}
  finally{busyRef.current=false;setBusy(false);}
 }
 return <main><div ref={host} className="viewport" aria-label="Generative art canvas"/>
 {error&&<div className="error" role="alert"><strong>Renderer unavailable</strong><pre>{error}</pre><button onClick={()=>location.reload()}>Reload</button></div>}
 {!hidden?<ControlDeck params={params} update={update} hide={()=>setHidden(true)} reset={()=>update(freshParams())} png={png} webm={webm} supported={!!webmType()} busy={busy} progress={progress} message={message}/>:<button className="reveal" onClick={()=>setHidden(false)} aria-label="Show studio controls">✳ Studio{busy?' · REC':''}</button>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
