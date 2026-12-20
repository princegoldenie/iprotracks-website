import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { searchParams: Promise<{ error?: string }> };
const staffRoles = ["academic_admin", "admin", "super_admin"];

export default async function AcademicAdminPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !staffRoles.includes(profile.role)) redirect("/dashboard");

  const { data: courses } = await supabase.from("courses")
    .select("id,title,status,category,updated_at")
    .in("status", ["submitted", "approved", "published"])
    .order("updated_at", { ascending: false });

  const submitted = courses?.filter((course) => course.status === "submitted").length || 0;
  const approved = courses?.filter((course) => course.status === "approved").length || 0;
  const published = courses?.filter((course) => course.status === "published").length || 0;

  return (
    <main className="workspace admin-workspace">
      <header className="workspace-header">
        <Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Academic administration</small></span></Link>
        <div className="workspace-header-actions"><Link className="header-cta" href="/instructor">Instructor studio</Link><Link className="header-cta" href="/dashboard">Learner workspace</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div>
      </header>
      <section className="instructor-content">
        <div className="instructor-hero"><div><div className="eyebrow eyebrow-dark">IPROTRACKS · ACADEMIC GOVERNANCE</div><h1>Academic admin studio</h1><p>Review course and lesson content, return work for revision, approve learning materials, and publish approved courses to the catalog.</p></div><span className="instructor-role">{profile.role.replace("_", " ").toUpperCase()}</span></div><div className="admin-finance-shortcut"><Link className="header-cta" href="/admin/assessments">Assessment governance ↗</Link></div><div className="admin-finance-shortcut"><Link className="header-cta" href="/admin/certificates">Certificate governance ↗</Link></div>{profile.role==="super_admin"&&<div className="admin-finance-shortcut"><Link className="header-cta" href="/admin/users">Member management ↗</Link></div>}{["admin","super_admin"].includes(profile.role)&&<div className="admin-finance-shortcut"><Link className="header-cta" href="/admin/payments">Payment verification ↗</Link></div>}
        {params.error&&<div className="auth-alert error" role="alert">{params.error}</div>}
        <div className="admin-stats-grid"><article><span>SUBMITTED FOR REVIEW</span><strong>{submitted}</strong></article><article><span>APPROVED · UNPUBLISHED</span><strong>{approved}</strong></article><article><span>LIVE IN CATALOG</span><strong>{published}</strong></article></div>
        <section className="authoring-panel admin-queue-panel"><div className="panel-eyebrow">ACADEMIC WORKFLOW</div><h2>Course review queue</h2><p className="panel-description">Open a course to inspect the course brief and its lessons. A course can only be published after each lesson has been approved.</p>
          {courses?.length?<div className="authoring-course-list">{courses.map((course)=><Link className="authoring-course-item" href={"/admin/courses/"+course.id} key={course.id}><span className="course-item-icon">✦</span><span className="course-item-info"><strong>{course.title}</strong><small>{course.category||"Uncategorized"} · Open review workspace</small></span><span className={"status-pill status-"+course.status}>{course.status.replace("_"," ")}</span></Link>)}</div>:<div className="catalog-empty catalog-empty-small"><p>No courses are currently submitted, approved, or published.</p></div>}
        </section>
      </section>
    </main>
  );
}
