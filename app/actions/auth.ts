"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const message = (value: string) => encodeURIComponent(value.slice(0, 180));
const coursePathPattern = /^\/courses\/[0-9a-f-]{36}$/i;

function getSiteBaseUrl() {
  const vercelEnv = process.env.VERCEL_ENV;
  const deploymentHost =
    vercelEnv === "production"
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
      : process.env.VERCEL_URL || process.env.NEXT_PUBLIC_SITE_URL;
  const configured = deploymentHost || process.env.NEXT_PUBLIC_SITE_URL;

  if (configured) {
    return (configured.startsWith("http") ? configured : "https://" + configured).replace(/\/+$/, "");
  }

  return process.env.NODE_ENV === "production" ? "" : "http://localhost:3000";
}

function authCallbackUrl(nextPath: "/dashboard" | "/reset-password") {
  const base = getSiteBaseUrl();
  if (!base) throw new Error("The public site URL is not configured for authentication emails.");
  return base + "/auth/callback?next=" + encodeURIComponent(nextPath);
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email.includes("@") || !password) redirect("/login?error=" + message("Enter a valid email and password."));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=" + message("Sign in failed. Check your details and try again."));

  const nextPath = String(formData.get("next") ?? "");
  redirect(coursePathPattern.test(nextPath) ? nextPath : "/dashboard");
}

export async function signupAction(formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const courseId = String(formData.get("courseId") ?? "");
  const nextPath = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(courseId)
    ? "/courses/" + courseId
    : "";

  if (fullName.length < 2 || !email.includes("@") || password.length < 8) {
    redirect("/signup?error=" + message("Provide your name, valid email, and password of at least 8 characters."));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: authCallbackUrl("/dashboard"),
    },
  });

  if (error) redirect("/signup?error=" + message("We could not create your account. Check details or try signing in."));
  const notice = message("Registration submitted. Check your email to confirm your account, then sign in.");
  redirect("/login?notice=" + notice + (nextPath ? "&next=" + encodeURIComponent(nextPath) : ""));
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordResetAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@") || email.length > 320) redirect("/forgot-password?error=" + message("Enter a valid email address."));

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: authCallbackUrl("/reset-password"),
  });
  if (error) redirect("/forgot-password?error=" + message("We could not send the reset link. Check the email and try again."));
  redirect("/forgot-password?notice=" + message("If an account exists for this email, a password-reset link has been sent."));
}

export async function updateProfileNameAction(formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  if (fullName.length < 2 || fullName.length > 120) redirect("/profile?error=" + message("Your display name must be 2–120 characters."));

  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const { data, error: updateError } = await supabase
    .from("profiles")
    .update({ full_name: fullName, updated_at: new Date().toISOString() })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (updateError || !data) redirect("/profile?error=" + message("Your profile could not be updated."));
  redirect("/profile?notice=" + message("Your display name has been updated."));
}
