import Link from "next/link";
import WorkspaceMobileMenu from "@/app/workspace-mobile-menu";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/app/actions/auth";
import SettingsPanel from "./settings-panel";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("full_name,email,role").eq("id", user.id).maybeSingle();
  return <main className="workspace learner-workspace"><header className="workspace-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks settings</small></span></Link><div className="workspace-header-actions"><Link className="header-cta" href="/dashboard">My workspace ↗</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div><WorkspaceMobileMenu /></header><section className="instructor-content profile-content"><Link className="back-link" href="/dashboard">← Back to workspace</Link><div className="instructor-hero"><div><div className="eyebrow eyebrow-dark">PREFERENCES & SECURITY</div><h1>Settings</h1><p>Adjust how iProTracks looks on this device and review your active browser session.</p></div></div><SettingsPanel name={profile?.full_name || user.email || "Learner"} email={profile?.email || user.email || ""} role={profile?.role || "learner"} /></section></main>;
}
