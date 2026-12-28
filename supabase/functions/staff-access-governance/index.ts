import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const url = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const siteUrl = Deno.env.get("SITE_URL") ?? Deno.env.get("NEXT_PUBLIC_SITE_URL") ?? "";

const roles = ["instructor", "instructional_designer", "academic_admin", "admin", "super_admin", "student"];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Authentication required." }, 401);
  const token = authorization.slice(7);
  const callerClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
  const { data: authData, error: authError } = await callerClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Invalid session." }, 401);

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: callerProfile } = await admin.from("profiles").select("role").eq("id", authData.user.id).maybeSingle();
  if (callerProfile?.role !== "super_admin") return json({ error: "Only IPPN Super Admin may manage staff access." }, 403);

  let body: { action?: string; email?: string; fullName?: string; role?: string; profileId?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const action = body.action;
  const targetRole = body.role ?? "";
  const actorId = authData.user.id;

  if (action === "invite") {
    const email = (body.email ?? "").trim().toLowerCase();
    const fullName = (body.fullName ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320 || fullName.length < 2 || fullName.length > 120) return json({ error: "Enter a valid email and staff name." }, 400);
    if (!roles.includes(targetRole) || targetRole === "student") return json({ error: "Select an authorized staff role." }, 400);
    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName, invited_by: actorId, invited_role: targetRole },
      redirectTo: siteUrl ? siteUrl.replace(/\/$/, "") + "/auth/callback?next=" + encodeURIComponent("/dashboard?view=staff") : undefined,
    });
    if (inviteError || !inviteData.user) return json({ error: inviteError?.message ?? "Invitation could not be sent." }, 400);
    const { error: roleError } = await admin.from("profiles").upsert({ id: inviteData.user.id, full_name: fullName, email, role: targetRole, access_active: true, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (roleError) {
      await admin.auth.admin.updateUserById(inviteData.user.id, { ban_duration: "876000h" });
      return json({ error: "Invitation was created but role assignment failed. Account access was suspended for safety; contact support." }, 500);
    }
    await admin.from("staff_access_audit").insert({ actor_id: actorId, target_id: inviteData.user.id, action: "invite", new_role: targetRole, target_email: email });
    return json({ ok: true, message: "Invitation sent to " + email + ".", userId: inviteData.user.id });
  }

  const profileId = body.profileId ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(profileId)) return json({ error: "Choose a valid staff account." }, 400);
  if (profileId === actorId) return json({ error: "You cannot deactivate or alter your own Super Admin account." }, 400);
  const { data: target, error: targetError } = await admin.from("profiles").select("id,email,role").eq("id", profileId).maybeSingle();
  if (targetError || !target) return json({ error: "Staff profile was not found." }, 404);
  if (target.role === "super_admin" && action !== "change_role") return json({ error: "Super Admin accounts require explicit role reassignment before deactivation." }, 403);

  if (action === "deactivate") {
    const { error } = await admin.auth.admin.updateUserById(profileId, { ban_duration: "876000h" });
    if (error) return json({ error: error.message }, 400);
    await admin.from("staff_access_audit").insert({ actor_id: actorId, target_id: profileId, action: "deactivate", old_role: target.role, target_email: target.email });
    return json({ ok: true, message: "Access deactivated. Their current and future sign-ins are blocked." });
  }
  if (action === "activate") {
    const { error } = await admin.auth.admin.updateUserById(profileId, { ban_duration: "0" });
    if (error) return json({ error: error.message }, 400);
    await admin.from("staff_access_audit").insert({ actor_id: actorId, target_id: profileId, action: "activate", old_role: target.role, target_email: target.email });
    return json({ ok: true, message: "Account access reactivated." });
  }
  if (action === "change_role") {
    if (!roles.includes(targetRole)) return json({ error: "Choose a valid role." }, 400);
    if (target.role === "super_admin" && targetRole !== "super_admin") return json({ error: "Super Admin role reassignment is guarded; use the owner-approved governance procedure." }, 403);
    const { error } = await admin.from("profiles").update({ role: targetRole, updated_at: new Date().toISOString() }).eq("id", profileId);
    if (error) return json({ error: error.message }, 400);
    await admin.from("staff_access_audit").insert({ actor_id: actorId, target_id: profileId, action: "change_role", old_role: target.role, new_role: targetRole, target_email: target.email });
    return json({ ok: true, message: "Role updated to " + targetRole.replace("_", " ") + "." });
  }
  return json({ error: "Unsupported action." }, 400);
});