"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const message = (value: string) => encodeURIComponent(value.slice(0, 180));
const coursePathPattern = /^\/courses\/[0-9a-f-]{36}$/i;

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email.includes("@") || !password) {
    redirect("/login?error=" + message("Enter a valid email and password."));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect("/login?error=" + message("Sign in failed. Check your details and try again."));
  }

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
    options: { data: { full_name: fullName } },
  });

  if (error) {
    redirect("/signup?error=" + message("We could not create your account. Check details or try signing in."));
  }

  const notice = message("Registration submitted. Check your email if verification is enabled.");
  redirect("/login?notice=" + notice + (nextPath ? "&next=" + encodeURIComponent(nextPath) : ""));
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
