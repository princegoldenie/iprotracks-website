import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {logoutAction} from "@/app/actions/auth";
import AiCourseCreatorForm from "./creator-form";
import WorkspaceMobileMenu from "@/app/workspace-mobile-menu";

export const maxDuration=300;
type Props={searchParams:Promise<{error?:string}>};
const creatorRoles=["instructional_designer","academic_admin","admin","super_admin"];

export default async function AiCourseCreatorPage({searchParams}:Props){
 const params=await searchParams;const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(!profile||!creatorRoles.includes(profile.role))redirect("/dashboard");
 const requestedProvider=(process.env.AI_PROVIDER||"").trim().toLowerCase();const providerName=requestedProvider==="groq"||(!requestedProvider&&Boolean(process.env.GROQ_API_KEY))?"Groq":"Gemini";const configured=providerName==="Groq"?Boolean(process.env.GROQ_API_KEY):Boolean(process.env.GEMINI_API_KEY);const privacyNote=providerName==="Groq"?"Groq states that API inputs and outputs are not used to train its models; they may be retained for up to 30 days unless Zero Data Retention is enabled.":"If this is Gemini unpaid/free quota, submitted prompts and outputs may be used to improve Google products and may be reviewed by humans. Do not upload confidential, proprietary, or personal data.";
 return <main className="workspace instructor-workspace"><header className="workspace-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iCourse Creator</small></span></Link><div className="workspace-header-actions"><Link className="header-cta" href="/instructor">Instructor studio</Link><Link className="header-cta" href="/dashboard">My workspace</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div><WorkspaceMobileMenu /></header><section className="instructor-content"><Link className="back-link" href="/instructor">← Back to instructor studio</Link><div className="instructor-hero"><div><div className="eyebrow eyebrow-dark">IPROTRACKS · iCOURSE CREATOR · AI-ASSISTED COURSE DESIGN</div><h1>iCourse Creator</h1><p>Transform a course brief into a structured course with measurable outcomes, modules, lesson drafts, and assessments. AI output remains a draft until a human reviews it and academic staff approve it.</p></div><span className="instructor-role">{profile.role.replace("_"," ").toUpperCase()}</span></div><div className="ai-creator-process"><div><span>01</span><strong>Brief</strong><small>Describe the learners and goals</small></div><div><span>02</span><strong>Generate</strong><small>Build a draft outline</small></div><div><span>03</span><strong>Review</strong><small>Edit generated content</small></div><div><span>04</span><strong>Save draft</strong><small>Submit for academic review later</small></div></div><AiCourseCreatorForm userId={user.id} configured={configured} providerName={providerName} privacyNote={privacyNote} initialError={params.error}/></section></main>;
}
