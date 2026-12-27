"use client";
import React,{useRef,useState} from "react";

type Message={role:"user"|"assistant";content:string};
function renderInline(text:string){
 const parts=text.split(/(\*\*.*?\*\*|__.*?__|\`.*?\`|\*[^*]+\*)/g);
 return parts.map((part,index)=>{
  if((part.startsWith("**")&&part.endsWith("**"))||(part.startsWith("__")&&part.endsWith("__")))return <strong key={index}>{part.slice(2,-2)}</strong>;
  if(part.startsWith("`")&&part.endsWith("`"))return <code key={index}>{part.slice(1,-1)}</code>;
  if(part.startsWith("*")&&part.endsWith("*"))return <em key={index}>{part.slice(1,-1)}</em>;
  return part;
 });
}
function renderText(content:string){
 const lines=content.replace(/\\r/g,"").split("\\n");
 const blocks:React.ReactNode[]=[];
 let i=0;
 while(i<lines.length){
  const line=lines[i].trim();
  if(!line){i++;continue;}
  const heading=line.match(/^(#{1,3})\\s+(.+)$/);
  if(heading){
   const level=heading[1].length, value=heading[2];
   const Tag=level===1?"h2":level===2?"h3":"h4";
   blocks.push(<Tag key={i}>{renderInline(value)}</Tag>);i++;continue;
  }
  if(/^[-*_]{3,}$/.test(line)){blocks.push(<div key={i} className="iprotracks-chat-rule"/>);i++;continue;}
  const bullet=line.match(/^(?:[-*+]\\s+|•\\s+)(.+)$/);
  if(bullet){
   const items:React.ReactNode[]=[];let j=i;
   while(j<lines.length){const match=lines[j].trim().match(/^(?:[-*+]\\s+|•\\s+)(.+)$/);if(!match)break;items.push(<li key={j}>{renderInline(match[1])}</li>);j++;}
   blocks.push(<ul key={i} className="iprotracks-chat-markdown-list">{items}</ul>);i=j;continue;
  }
  const ordered=line.match(/^(\\d+)[.)]\\s+(.+)$/);
  if(ordered){
   const items:React.ReactNode[]=[];let j=i;
   while(j<lines.length){const match=lines[j].trim().match(/^(\\d+)[.)]\\s+(.+)$/);if(!match)break;items.push(<li key={j}>{renderInline(match[2])}</li>);j++;}
   blocks.push(<ol key={i} className="iprotracks-chat-markdown-list" start={Number(ordered[1])}>{items}</ol>);i=j;continue;
  }
  if(line.startsWith(">")){
   const quote=[];let j=i;
   while(j<lines.length&&lines[j].trim().startsWith(">")){quote.push(lines[j].trim().replace(/^>\\s?/,""));j++;}
   blocks.push(<blockquote key={i} className="iprotracks-chat-quote">{quote.map((q,k)=><p key={k}>{renderInline(q)}</p>)}</blockquote>);i=j;continue;
  }
  const paragraph=[line];let j=i+1;
  while(j<lines.length){
   const next=lines[j].trim();
   if(!next||/^(#{1,3})\\s+/.test(next)||/^(?:[-*+]\\s+|•\\s+)/.test(next)||/^\\d+[.)]\\s+/.test(next)||next.startsWith(">")||/^[-*_]{3,}$/.test(next))break;
   paragraph.push(next);j++;
  }
  blocks.push(<p key={i}>{paragraph.map((p,k)=><React.Fragment key={k}>{k>0?" ":""}{renderInline(p)}</React.Fragment>)}</p>);i=j;
 }
 return blocks;
}
export default function FloatingLmsAssistant(){
 const [tucked,setTucked]=useState(false),[open,setOpen]=useState(false),[messages,setMessages]=useState<Message[]>([]),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const scrollRef=useRef<HTMLDivElement|null>(null);
 async function send(){const content=draft.trim();if(!content||busy)return;const next=[...messages,{role:"user" as const,content}];setMessages(next);setDraft("");setError("");setBusy(true);try{const response=await fetch("/api/platform-assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next.slice(-8).map(m=>({...m,content:m.content.slice(0,1800)}))})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Assistant unavailable.");setMessages([...next,{role:"assistant",content:data.answer}]);requestAnimationFrame(()=>{if(scrollRef.current)scrollRef.current.scrollTop=scrollRef.current.scrollHeight;});}catch(e){setError(e instanceof Error?e.message:"Request failed.");}finally{setBusy(false);}}
 return <div className={"iprotracks-floating-assistant"+(tucked?" is-tucked":"")}>
  {open&&!tucked&&<section className="iprotracks-chat-popover" role="dialog" aria-label="iProTracks Platform Assistant">
   <header className="iprotracks-chat-header"><div className="iprotracks-chat-brand"><span className="iprotracks-chat-brand-icon" aria-hidden="true">✦</span><div><strong>iProTracks Assistant</strong><small>Platform-wide support · AI</small></div></div><button type="button" className="iprotracks-chat-close" aria-label="Minimize assistant" title="Minimize" onClick={()=>setOpen(false)}>−</button></header>
   <div className="iprotracks-chat-messages" ref={scrollRef} aria-live="polite">{messages.length===0?<div className="iprotracks-chat-welcome"><h3>How can I help?</h3><p>I can guide you around iProTracks, explain platform workflows, and help with your learning or authorized staff work.</p><div className="iprotracks-chat-suggestions">{["How do I navigate my courses?","What can the iProTracks platform do?","How can I get help with an assessment?"].map(s=><button key={s} type="button" onClick={()=>setDraft(s)}>{s}</button>)}</div></div>:messages.map((m,i)=><article key={i} className={"iprotracks-chat-message "+m.role}><small>{m.role==="user"?"YOU":"IPROTRACKS ASSISTANT"}</small><div className="iprotracks-chat-message-content">{renderText(m.content)}</div></article>)}{busy&&<div className="iprotracks-chat-thinking"><span/> Assistant is thinking…</div>}</div>
   {error&&<p className="iprotracks-chat-error" role="alert">{error}</p>}
   <form className="iprotracks-chat-compose" onSubmit={e=>{e.preventDefault();void send();}}><textarea aria-label="Message the iProTracks Assistant" placeholder="Ask about iProTracks…" value={draft} onChange={e=>setDraft(e.target.value)} rows={2} maxLength={1800} disabled={busy}/><button type="submit" disabled={busy||!draft.trim()} aria-label="Send message">{busy?"…":"↑"}</button></form>
   <footer className="iprotracks-chat-footer">AI can make mistakes. Academic decisions remain with authorized IPPN staff.</footer>
  </section>}
  {tucked?<button className="iprotracks-assistant-handle" type="button" aria-label="Restore assistant to its original position" title="Tap to restore" onClick={()=>setTucked(false)}><span aria-hidden="true">‹</span><span className="iprotracks-assistant-handle-label">AI</span></button>
  :<div className="iprotracks-assistant-controls"><button className="iprotracks-assistant-fab" type="button" aria-label={open?"Minimize iProTracks Assistant":"Open iProTracks Assistant chat"} title="Open the iProTracks Assistant chat" onClick={()=>setOpen(v=>!v)}><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 15v5M16.5 17.5h5"/></svg><span>AI</span></button><button type="button" className="iprotracks-assistant-tuck" onClick={()=>{setTucked(true);setOpen(false);}} aria-label="Attach assistant icon to the right screen edge" title="Tuck to screen edge">›</button></div>}
 </div>;
}
