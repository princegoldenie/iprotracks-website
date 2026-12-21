import Link from "next/link";
import { redirect } from "next/navigation";
import { createCourseAction } from "@/app/actions/courses";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { searchParams: Promise<{ error?: string }> };
const authorRoles = ["instructor", "instructional_designer", "academic_admin", "admin", "super_admin"];

export default async function InstructorStudioPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !authorRoles.includes(profile.role)) redirect("/dashboard");

  let query = supabase.from("courses").select("id,title,status,category,created_at").order("created_at", { ascending: false });
  if (!["academic_admin", "admin", "super_admin"].includes(profile.role)) query = query.eq("instructor_id", user.id);
  const { data: courses } = await query;

  return (
    <main className="workspace instructor-workspace">
      <header className="workspace-header">
        <Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Instructor studio</small></span></Link>
        <div className="workspace-header-actions">{["instructional_designer", "academic_admin", "admin", "super_admin"].includes(profile.role) && <Link className="header-cta" href="/instructor/ai-course-creator">iCourse Creator ✦</Link>}<Link className="header-cta" href="/dashboard">Learner workspace</Link><Link className="header-cta" href="/profile">My profile ↗</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div>
      </header>
      <section className="instructor-content">
        <div className="instructor-hero"><div><div className="eyebrow eyebrow-dark">IPROTRACKS · COURSE AUTHORING</div><h1>Course authoring studio</h1><p>Create practical courses, organize lessons, and submit your content for academic review. Publishing is reserved for authorized academic staff.</p></div><span className="instructor-role">{profile.role.replace("_", " ").toUpperCase()}</span></div>
        {params.error && <div className="auth-alert error" role="alert">{params.error}</div>}
        <div className="instructor-columns">
          <section className="authoring-panel"><div className="panel-eyebrow">START A NEW TRACK</div><h2>Create a course draft</h2><p className="panel-description">Set the course title, subject area and learning level. Core Course or Short Course classification will be managed as a separate programme setting in the next authoring update.</p>
            <form className="authoring-form" action={createCourseAction}>
              <label>Course title<input name="title" placeholder="e.g. Professional Web Development" minLength={3} maxLength={120} required /></label>
              <label>Course description<textarea name="description" rows={4} maxLength={2000} placeholder="Describe the learning journey and practical value." /></label>
              <div className="form-two-columns"><label>Subject area<select name="category" defaultValue=""><option value="">Choose subject area</option><option>Technology</option><option>Business</option><option>Creative</option><option>Professional development</option><option>Leadership</option><option>Other</option></select></label><label>Level<select name="level" defaultValue=""><option value="">Choose level</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>All levels</option></select></label></div>
              <div className="form-two-columns"><label>Duration (hours)<input name="durationHours" type="number" min={1} max={2000} placeholder="e.g. 40" /></label><label>Price (NGN)<input name="price" type="number" min={0} max={100000000} step="0.01" defaultValue={0} required /></label></div>
              <button className="button-primary" type="submit">Create course draft <span>↗</span></button>
            </form>
          </section>
          <section className="authoring-panel course-list-panel"><div className="panel-eyebrow">YOUR AUTHORING QUEUE</div><h2>Courses</h2><p className="panel-description">{courses?.length||0} course draft(s) and track(s) in your workspace.</p>
            {courses?.length?<div className="authoring-course-list">{courses.map(course=><Link className="authoring-course-item" href={"/instructor/courses/"+course.id} key={course.id}><span className="course-item-icon">↗</span><span className="course-item-info"><strong>{course.title}</strong><small>{course.category||"Uncategorized"} · Manage lessons</small></span><span className={"status-pill status-"+course.status}>{course.status.replace("_"," ")}</span></Link>)}</div>:<div className="catalog-empty catalog-empty-small"><p>Your course queue is empty. Create your first course draft to begin.</p></div>}
          </section>
        </div>
      </section>
    </main>
  );
}
