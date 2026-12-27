"use client";

import Link from "next/link";
import {useRef,useState} from "react";

export default function FloatingLmsAssistant(){
 const [tucked,setTucked]=useState(false);
 const startX=useRef<number|null>(null);
 const moved=useRef(false);
 function pointerDown(e:React.PointerEvent<HTMLAnchorElement|HTMLButtonElement>){startX.current=e.clientX;moved.current=false;}
 function pointerMove(e:React.PointerEvent<HTMLAnchorElement|HTMLButtonElement>){if(startX.current!==null&&Math.abs(e.clientX-startX.current)>12)moved.current=true;}
 function pointerUp(e:React.PointerEvent<HTMLAnchorElement|HTMLButtonElement>){if(startX.current===null)return;const delta=e.clientX-startX.current;if(delta>75)setTucked(true);else if(delta< -65)setTucked(false);startX.current=null;}
 return <div className={"iprotracks-floating-assistant"+(tucked?" is-tucked":"")} aria-label="Floating iProTracks assistant shortcut">
  {tucked?<button className="iprotracks-assistant-handle" type="button" aria-label="Swipe left or tap to restore assistant shortcut" title="Restore assistant shortcut" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onClick={()=>{if(!moved.current)setTucked(false);}}> <span aria-hidden="true">‹</span><span className="iprotracks-assistant-handle-label">AI</span></button>
  :<Link href="/assistant" className="iprotracks-assistant-fab" aria-label="Open iProTracks AI Assistant" title="Open iProTracks AI Assistant. Swipe right to tuck it to the screen edge." onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onClick={e=>{if(moved.current)e.preventDefault();}}>
   <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 15v5M16.5 17.5h5"/></svg><span>AI</span>
  </Link>}
 </div>;
}
