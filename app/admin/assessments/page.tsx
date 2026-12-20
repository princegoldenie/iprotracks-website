import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { searchParams: Promise<{ error?: string; notice?: string }> };
const staffRoles = ["academic_admin", "admin", "super_admin"];

export default async function AssessmentGovernancePage({ searchParams }: Props) {
  const messages = await searchParams;
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !staffRoles.includes(profile.role)) redirect("/dashboard");

  const { data: assessments } = await supabase.from("assessments")
    .select("id,title,assessment_type,status,passing_score,attempts_allowed,course_id,updated_at")
    .in("status", ["submitted", "approved", "published"])
    .order("updated_at", { ascending: false });
  const courseIds = Array.from(new Set((assessments || []).map((item) => item.course_id)));
  const { data: courses } = courseIds.length ? await supabase.from("courses").select("id,title,status").in("id", courseIds) : { data: [] };
  const courseMap = new Map((courses || []).map((course) => [course.id, course]));

  return (
    <main className="workspace admin-workspace">
      <header className="workspace-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Assessment governance</small></span></Link><div className="workspace-header-actions"><Link className="header-cta" href="/admin">Academic admin</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div></header>
      <section className="instructor-content">
        <Link className="back-link" href="/admin">← Back to academic admin studio</Link>
        <div className="instructor-hero"><div><div className="eyebrow eyebrow-dark">ACADEMIC GOVERNANCE · ASSESSMENT QA</div><h1>Assessment review</h1><p>Inspect assessment questions and answer keys, approve submitted assessments, and publish them only after their associated course is live.</p></div><span className="instructor-role">{profile.role.replace("_"," ").toUpperCase()}</span></div>
        {messages.error&&<div className="auth-alert error" role="alert">{messages.error}</div>}{messages.notice&&<div className="auth-alert" role="status">{messages.notice}</div>}
        <section className="authoring-panel admin-queue-panel"><div className="panel-eyebrow">ASSESSMENT WORKFLOW</div><h2>Assessment queue <span className="lesson-count">{assessments?.length||0}</span></h2><p className="panel-description">Submitted assessments need academic review. Approved assessments can be published when their course is published.</p>
          {assessments?.length?<div className="authoring-course-list">{assessments.map((item)=>{const course=courseMap.get(item.course_id);return <Link className="authoring-course-item" href={"/admin/assessments/"+item.id} key={item.id}><span className="course-item-icon">{item.assessment_type==="quiz"?"?":"✦"}</span><span className="course-item-info"><strong>{item.title}</strong><small>{course?.title||"Course"} · {item.assessment_type.toUpperCase()} · Pass mark {item.passing_score}%</small></span><span className={"status-pill status-"+item.status}>{item.status}</span></Link>})}</div>:<div className="catalog-empty catalog-empty-small"><p>No assessments are currently submitted, approved, or published.</p></div>}
        </section>
      </section>
    </main>
  );
}
