import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/app/actions/auth";

const items = [
  ["01", "My learning", "Your enrolled tracks, lessons, and progress will appear here as the learner engine is connected.", "IN DEVELOPMENT"],
  ["02", "Assessments", "Quizzes, practical assignments, and feedback are being integrated.", "IN DEVELOPMENT"],
  ["03", "Certificates", "Completion records and certification workflows follow assessment QA.", "PLANNED"],
];
const authorRoles = ["instructor", "academic_admin", "admin", "super_admin"];

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claims?.claims?.sub) redirect("/login");

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const name = user.user_metadata?.full_name || user.email || "Learner";
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const canAuthor = Boolean(profile && authorRoles.includes(profile.role));
  const canAdmin = Boolean(profile && ["academic_admin", "admin", "super_admin"].includes(profile.role));

  return (
    <main className="workspace">
      <header className="workspace-header">
        <Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks workspace</small></span></Link>
        <div className="workspace-header-actions">{profile?.role === "instructor" && <Link className="header-cta" href="/instructor">Instructor studio ↗</Link>}{canAdmin && <><Link className="header-cta" href="/instructor">Course authoring ↗</Link><Link className="header-cta" href="/admin">Academic admin ↗</Link></>}<form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div>
      </header>
      <section className="workspace-content">
        <div className="eyebrow eyebrow-dark">LEARNER WORKSPACE</div>
        <h1>Welcome, {name}.</h1>
        <p className="workspace-intro">Your personal learning space is being prepared. Course enrollment, learning progress, and learner tools will be connected in the next build stages.</p>
        <div className="workspace-grid">{items.map(([id,title,text,status])=><article className="workspace-card" key={id}><span className="card-number">{id} / IPROTRACKS</span><h2>{title}</h2><p>{text}</p><span className="workspace-status">{status}</span></article>)}</div>
      </section>
    </main>
  );
}
