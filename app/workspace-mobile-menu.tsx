import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

const authorRoles = ["instructor", "instructional_designer", "academic_admin", "admin", "super_admin"];
const creatorRoles = ["instructional_designer", "academic_admin", "admin", "super_admin"];

export default async function WorkspaceMobileMenu() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle() : { data: null };
  const role = profile?.role || "";
  const canAuthor = authorRoles.includes(role);
  const canCreate = creatorRoles.includes(role);
  const canAdmin = ["academic_admin", "admin", "super_admin"].includes(role);
  const canFinance = ["admin", "super_admin"].includes(role);
  return <details className="workspace-mobile-menu">
    <summary aria-label="Open workspace menu"><span className="workspace-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span><b>Menu</b></summary>
    <nav aria-label="Workspace navigation">
      <Link href={role === "super_admin" ? "/dashboard?view=learner" : "/dashboard"}>Learner workspace</Link><Link href="/courses">Explore course catalog</Link><Link href="/assistant">AI assistant</Link>
      {canAuthor && <Link href="/instructor">Instructor Studio</Link>}
      {canCreate && <Link className="workspace-menu-highlight" href="/instructor/ai-course-creator">iCourse Creator (ICC)</Link>}
      {canAdmin && <Link href="/admin">Academic Admin</Link>}{role === "super_admin" && <Link href="/admin/grader-authorizations">Grader access</Link>}{canFinance && <Link href="/admin/payments">Finance</Link>}
      <Link href="/profile">My profile</Link><Link href="/settings">Settings & devices</Link><Link href="/help">Help centre & FAQ</Link>
      <form action={logoutAction}><button type="submit">Sign out</button></form>
    </nav>
  </details>;
}