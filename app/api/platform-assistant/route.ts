import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

export const runtime="nodejs";
type ChatMessage={role:"user"|"assistant";content:string};

const platformGuide=`iProTracks is IPPN Global Academy's learning and academic-work platform.
Platform-wide support areas include:
- Learner dashboard and course catalogue: finding enrolled courses, navigating modules and lessons, and understanding learning progress.
- Assessments: objective quizzes, project assessments, submission status, feedback, progression and completion. Project AI scores are provisional and authorized academic staff finalize project grades.
- Course assistant: a separate course-grounded assistant experience accessible from the menu at /assistant.
- Instructor Studio: course authoring and course/lesson/assessment academic review workflow, available to authorized staff.
- Academic Admin and Super Admin governance: assessment review and course-scoped grader authorization/revocation; only Super Admin has final authority.
- Account/help navigation: profile and Help Centre when available in the signed-in application.
Do not invent exact buttons, settings, current enrollment, grade, payment, certificate status, or permissions. If the user's question depends on their account or an unseen page, explain the appropriate page to check or direct them to authorized academic support. Do not say you performed an action or accessed records unless tools actually did so.`;

export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return NextResponse.json({error:"Please sign in to use the iProTracks Assistant."},{status:401});
 const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profileError||!profile)return NextResponse.json({error:"Your account role could not be verified."},{status:403});
 const role=profile.role;
 const allowed=["student","instructor","instructional_designer","academic_admin","admin","super_admin","support"];
 if(!allowed.includes(role))return NextResponse.json({error:"This account role is not enabled for the assistant."},{status:403});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid request body."},{status:400});}
 const record=body as {messages?:unknown};
 const messages=Array.isArray(record.messages)?record.messages.filter((m):m is ChatMessage=>Boolean(m)&&typeof m==="object"&&(m as ChatMessage).role&&["user","assistant"].includes((m as ChatMessage).role)&&typeof (m as ChatMessage).content==="string").slice(-8):[];
 if(!messages.length||messages.some(m=>m.content.length>1800)||messages[messages.length-1]?.role!=="user")return NextResponse.json({error:"Send a message of up to 1,800 characters."},{status:400});
 const {data:quota,error:quotaError}=await supabase.rpc("consume_lms_assistant_quota");
 if(quotaError)return NextResponse.json({error:"The assistant quota could not be checked securely."},{status:503});
 if(quota!=="allowed")return NextResponse.json({error:"You have reached the assistant rate limit. Try again in a minute."},{status:429});
 const apiKey=process.env.GROQ_API_KEY;
 if(!apiKey)return NextResponse.json({error:"The AI provider is not configured for this deployment yet."},{status:503});
 const model=process.env.GROQ_MODEL||"openai/gpt-oss-120b";
 const roleGuidance=role==="student"?"You are assisting a learner. Explain how to use iProTracks, clarify learning platform workflows, and encourage academic integrity. Do not provide answer keys or complete assessment submissions.":"You are assisting an iProTracks staff member in the verified role "+role+". Explain platform workflows and provide drafting/support advice only. Do not perform or claim privileged actions; course approval, grader authorization, and final grades remain governed by authorized workflows.";
 try{
  const response=await fetch("https://api.groq.com/openai/v1/chat/completions",{
   method:"POST",
   headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},
   body:JSON.stringify({
    model,
    messages:[
     {role:"system",content:"You are the iProTracks Platform Assistant for IPPN Global Academy. You help users across the full iProTracks program, not just lesson content. "+roleGuidance+" Use the platform guide below as grounded reference; if uncertain, say so rather than guessing. Write polished professional, warm, mobile-friendly responses: clear headings when helpful, concise paragraphs, Markdown bold, and numbered/bulleted steps. Avoid raw Markdown symbols as decoration and walls of text.\\n\\nPLATFORM GUIDE:\\n"+platformGuide},
     {role:"user",content:"Use this conversation context to answer the user's latest question. Prior messages:\\n"+messages.slice(0,-1).map(m=>m.role.toUpperCase()+": "+m.content).join("\\n")+"\\nLATEST QUESTION:\\n"+messages[messages.length-1].content}
    ],
    temperature:0.35,
    max_tokens:900
   })
  });
  if(!response.ok)return NextResponse.json({error:"The assistant is temporarily unavailable. Please try again."},{status:502});
  const data=await response.json();const answer=data.choices?.[0]?.message?.content;
  if(typeof answer!=="string"||!answer.trim())return NextResponse.json({error:"The assistant returned an empty response."},{status:502});
  return NextResponse.json({answer:answer.trim()});
 }catch{return NextResponse.json({error:"Unable to reach the assistant right now. Please try again."},{status:502});}
}
