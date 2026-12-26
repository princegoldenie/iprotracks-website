"use client";

import {useEffect,useRef,useState} from "react";

type Props={title:string;description?:string|null;content:string};

export default function LessonAudioReader({title,description,content}:Props){
 const utteranceRef=useRef<SpeechSynthesisUtterance|null>(null);
 const [supported,setSupported]=useState(false);
 const [playing,setPlaying]=useState(false);
 const [paused,setPaused]=useState(false);
 const [rate,setRate]=useState(1);

 useEffect(()=>{setSupported(typeof window!=="undefined"&&"speechSynthesis" in window&&"SpeechSynthesisUtterance" in window);return()=>{if(typeof window!=="undefined"&&"speechSynthesis" in window)window.speechSynthesis.cancel();};},[]);
 function stop(){if(!supported)return;window.speechSynthesis.cancel();utteranceRef.current=null;setPlaying(false);setPaused(false);}
 function play(){
  if(!supported)return;
  if(paused){window.speechSynthesis.resume();setPaused(false);setPlaying(true);return;}
  window.speechSynthesis.cancel();
  const plain=content.replace(/[#*_>`]/g," ").replace(/\s+/g," ").trim();
  const utterance=new SpeechSynthesisUtterance([title,description||"",plain].filter(Boolean).join(". "));
  utterance.rate=rate;utterance.lang="en";
  utterance.onstart=()=>{setPlaying(true);setPaused(false);};
  utterance.onend=()=>{setPlaying(false);setPaused(false);utteranceRef.current=null;};
  utterance.onerror=()=>{setPlaying(false);setPaused(false);utteranceRef.current=null;};
  utteranceRef.current=utterance;window.speechSynthesis.speak(utterance);
 }
 function pause(){if(!supported||!playing)return;window.speechSynthesis.pause();setPaused(true);setPlaying(false);}
 return <section className="lesson-audio-reader" aria-label="Listen to lesson">
  <div className="lesson-audio-reader-copy"><strong>Listen to this lesson</strong><small>Audio reader · browser voice</small></div>
  {!supported?<p className="lesson-audio-unavailable">Audio reading is not supported by this browser.</p>:<div className="lesson-audio-controls">
   {!playing?<button type="button" className="lesson-audio-button" onClick={play}>{paused?"Resume audio":"Play audio"}</button>:<button type="button" className="lesson-audio-button" onClick={pause}>Pause</button>}
   <button type="button" className="lesson-audio-button lesson-audio-secondary" onClick={stop} disabled={!playing&&!paused}>Stop</button>
   <label className="lesson-audio-speed">Speed<select value={rate} onChange={e=>{const next=Number(e.target.value);setRate(next);if(utteranceRef.current)utteranceRef.current.rate=next;}}><option value={0.75}>0.75×</option><option value={1}>1×</option><option value={1.25}>1.25×</option><option value={1.5}>1.5×</option><option value={1.75}>1.75×</option></select></label>
  </div>}
 </section>;
}
