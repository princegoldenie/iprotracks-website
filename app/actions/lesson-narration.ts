"use server";

import {createClient} from "@/lib/supabase/server";

type NarrationResult={ok:true;text:string}|{ok:false;error:string};

export async function prepareLessonNarration(courseId:string,lessonId:string,title:string,description:string|null,content:string,locale:string):Promise<NarrationResult>{
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return {ok:false,error:"Please sign in again to listen to this lesson."};
 if(!courseId||!lessonId||!locale||content.trim().length<20)return {ok:false,error:"The lesson or chosen language is missing."};
 if(content.length>26000)return {ok:false,error:"This lesson is too long to prepare for audio in one pass. Please contact academic support."};
 const {data:enrollment}=await supabase.from("enrollments").select("id,status").eq("user_id",user.id).eq("course_id",courseId).maybeSingle();
 if(!enrollment||!["active","completed"].includes(enrollment.status))return {ok:false,error:"An active course enrollment is required to prepare lesson audio."};
 const {data:lesson}=await supabase.from("lessons").select("id").eq("id",lessonId).eq("course_id",courseId).in("status",["approved","published"]).maybeSingle();
 if(!lesson)return {ok:false,error:"This lesson is not available for audio preparation."};
 const requestedProvider=(process.env.AI_PROVIDER||"").trim().toLowerCase();
 const provider=requestedProvider==="groq"||(!requestedProvider&&Boolean(process.env.GROQ_API_KEY))?"groq":"gemini";
 const apiKey=provider==="groq"?process.env.GROQ_API_KEY:process.env.GEMINI_API_KEY;
 if(!apiKey)return {ok:false,error:"AI audio preparation is not configured on the server yet."};
 const model=(provider==="groq"?(process.env.GROQ_MODEL||"openai/gpt-oss-120b"):(process.env.GEMINI_MODEL||"gemini-3.8-flash")).trim();
 const language=locale.split("-")[0];
 let languageName=language;
 try{languageName=new Intl.DisplayNames(["en"],{type:"language"}).of(language)||language;}catch{}
 const prompt=`Create a high-quality spoken teaching script for an IPPN Global Academy lesson. Output ONLY the narration text, no markdown, JSON, headings about your process, or stage directions.
Target spoken language: ${languageName} (locale ${locale}). Write entirely in the target language using natural native phrasing, idioms, grammar, pronunciation-friendly word order, and culturally neutral examples. It must sound like a knowledgeable native-language tutor teaching in that language, not an English speaker reading translated words. Avoid transliterating English where a natural target-language term exists.
Teaching approach: address the learner warmly; introduce the lesson purpose; explain concepts in clear, stepwise teaching language; announce section transitions naturally; explain examples and tables verbally in context; add short verbal signposts such as "let's examine this" or their natural equivalents. Keep the substance faithful to the provided lesson. Do not invent claims, figures, examples, sources, or assessment answers. Convert lists into listener-friendly spoken phrases; skip visual-only formatting, markdown syntax, decorative labels, and table separators while retaining their useful information. Make the script articulate, comprehensive, and easy to follow; do not reduce it to a brief summary.
Lesson title: ${title}
Lesson description: ${description||"Not provided"}
Lesson content (reference material):
${content}`;
 try{
  let response:Response;let text="";
  if(provider==="groq"){
   response=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+apiKey},body:JSON.stringify({model,temperature:0.25,max_completion_tokens:5000,messages:[{role:"system",content:"You are a multilingual native-language educational narrator. Follow the output-only instruction."},{role:"user",content:prompt}]}),signal:AbortSignal.timeout(90000)});
   const body=await response.json() as {error?:{message?:string};choices?:{finish_reason?:string;message?:{content?:string|null}}[]};
   if(!response.ok)return {ok:false,error:"Audio script preparation failed ("+response.status+"): "+(body.error?.message||"Provider error.")};
   if(body.choices?.[0]?.finish_reason==="length")return {ok:false,error:"The audio teaching script reached the provider output limit. Please split the lesson into smaller sections."};
   text=body.choices?.[0]?.message?.content?.trim()||"";
  }else{
   response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":apiKey},body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{temperature:0.25,maxOutputTokens:5000}}),signal:AbortSignal.timeout(90000)});
   const body=await response.json() as {error?:{message?:string};candidates?:{finishReason?:string;content?:{parts?:{text?:string}[]}}[]};
   if(!response.ok)return {ok:false,error:"Audio script preparation failed ("+response.status+"): "+(body.error?.message||"Provider error.")};
   if(body.candidates?.[0]?.finishReason==="MAX_TOKENS")return {ok:false,error:"The audio teaching script reached the provider output limit. Please split the lesson into smaller sections."};
   text=body.candidates?.[0]?.content?.parts?.map((part)=>part.text||"").join("\\n").trim()||"";
  }
  if(text.length<80)return {ok:false,error:"The AI did not return a complete teaching narration. Please try again."};
  return {ok:true,text};
 }catch(error){return {ok:false,error:error instanceof Error?error.message:"Audio script preparation failed. Please retry."};}
}
