"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { acquireCourseEditLock, heartbeatCourseEditLock, releaseCourseEditLock, overrideCourseEditLock } from "@/app/actions/course-locks";

type LockInfo = { editor_id: string; expires_at: string; full_name: string | null };
export default function CourseEditPresence({ courseId, userId, initialLock, superAdmin }: { courseId: string; userId: string; initialLock: LockInfo | null; superAdmin: boolean }) {
  const [lock, setLock] = useState<LockInfo | null>(initialLock);
  const [mine, setMine] = useState(initialLock?.editor_id === userId);
  const [notice, setNotice] = useState("");
  const refresh = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.from("course_edit_locks").select("editor_id,expires_at").eq("course_id", courseId).maybeSingle();
    if (!data || new Date(data.expires_at).getTime() <= Date.now()) { setLock(null); setMine(false); return; }
    const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", data.editor_id).maybeSingle();
    setLock({ ...data, full_name: profile?.full_name || "Authorized staff" });
    setMine(data.editor_id === userId);
  }, [courseId, userId]);
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("course-edit-lock-" + courseId).on("postgres_changes", { event: "*", schema: "public", table: "course_edit_locks", filter: "course_id=eq." + courseId }, () => { void refresh(); }).subscribe();
    const timer = window.setInterval(() => { void refresh(); if (mine) void heartbeatCourseEditLock(courseId); }, 45000);
    void refresh();
    return () => { window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [courseId, refresh, mine]);
  async function start() {
    const result = await acquireCourseEditLock(courseId);
    setNotice(result.message || (result.ok ? "You now hold the editing lock." : ""));
    if (result.ok) { setMine(true); await refresh(); }
  }
  async function release() {
    const result = await releaseCourseEditLock(courseId);
    if (result.ok) { setMine(false); setNotice("Editing lock released."); await refresh(); }
  }
  async function takeover() {
    const result = await overrideCourseEditLock(courseId);
    setNotice(result.message || "");
    if (result.ok) { setMine(true); await refresh(); }
  }
  return <section className="authoring-panel" aria-live="polite">
    <div className="panel-eyebrow">LIVE COURSE WORKSPACE</div>
    <h2>{lock ? (mine ? "You are currently editing this course" : "Course currently being edited") : "Course editing availability"}</h2>
    <p className="panel-description">{lock ? (mine ? "Your editing session is active. Other staff will see this ownership indicator." : (lock.full_name || "An authorized staff member") + " holds the editing lock. Please avoid making changes until the lock is released or expires.") : "No active editor is detected. Acquire the editing lock before making changes to prevent staff from colliding."}</p>
    <div className="review-action-row">{!lock && <button className="button-primary" type="button" onClick={start}>Start editing <span>↗</span></button>}{mine && <button className="button-quiet review-return-button" type="button" onClick={release}>Finish editing and release lock</button>}{lock && !mine && superAdmin && <button className="button-primary" type="button" onClick={takeover}>Super Admin: take over lock</button>}</div>
    {notice && <p className="detail-muted" role="status">{notice}</p>}
  </section>;
}
