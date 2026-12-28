"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const message = (value: string) => encodeURIComponent(value.slice(0, 180));

async function requireSuperAdmin() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,access_active").eq("id", user.id).maybeSingle();
  if (!profile || profile.role !== "super_admin" || profile.access_active === false) redirect("/admin");
  return supabase;
}

async function invokeGovernance(payload: Record<string, string>) {
  const supabase = await requireSuperAdmin();
  const { data, error } = await supabase.functions.invoke("staff-access-governance", { body: payload });
  if (error) return { error: error.message || "Staff access request failed." };
  if (!data?.ok) return { error: data?.error || "Staff access request failed." };
  return { message: data.message || "Staff access updated." };
}

export async function inviteStaffAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const role = String(formData.get("role") ?? "");
  const result = await invokeGovernance({ action: "invite", email, fullName, role });
  redirect("/admin/users?" + (result.error ? "error=" : "notice=") + message(result.error || result.message || ""));
}

export async function updateProfileRoleAction(formData: FormData) {
  const profileId = String(formData.get("profileId") ?? "");
  const role = String(formData.get("role") ?? "");
  const result = await invokeGovernance({ action: "change_role", profileId, role });
  redirect("/admin/users?" + (result.error ? "error=" : "notice=") + message(result.error || result.message || ""));
}

export async function setStaffAccessAction(formData: FormData) {
  const profileId = String(formData.get("profileId") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!["activate", "deactivate"].includes(action)) redirect("/admin/users?error=" + message("Choose a valid access action."));
  const result = await invokeGovernance({ action, profileId });
  redirect("/admin/users?" + (result.error ? "error=" : "notice=") + message(result.error || result.message || ""));
}
