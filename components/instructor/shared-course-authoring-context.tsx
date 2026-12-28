"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveSharedCourseContextAction } from "@/app/actions/course-authoring-context";

export default function SharedCourseAuthoringContext({ courseId, currentUserId, initialContext, initialUpdatedByName, readOnly }: { courseId: string; currentUserId: string; initialContext: string; initialUpdatedByName: string | null; readOnly: boolean }) {
  const [value, setValue] = useState(initialContext);
  const [updatedByName, setUpdatedByName] = useState(initialUpdatedByName);
  const [lockedByOther, setLockedByOther] = useState(readOnly);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    async function refreshLock() {
      const { data } = await supabase.from("course_edit_locks").select("editor_id,expires_at").eq("course_id", courseId).maybeSingle();
      if (!active) return;
      setLockedByOther(Boolean(data && data.editor_id !== currentUserId && new Date(data.expires_at).getTime() > Date.now()));
    }
    const contextChannel = supabase.channel("shared-course-context-" + courseId)
      .on("postgres_changes", { event: "*", schema: "public", table: "course_authoring_context", filter: "course_id=eq." + courseId }, async (event) => {
        const next = event.new as { shared_context?: string; updated_by?: string } | undefined;
        if (next && typeof next.shared_context === "string" && document.activeElement !== textAreaRef.current) {
          setValue(next.shared_context);
          if (next.updated_by) {
            const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", next.updated_by).maybeSingle();
            if (active) setUpdatedByName(profile?.full_name || "A relevant staff member");
          } else if (active) setUpdatedByName(null);
        }
      }).subscribe();
    const lockChannel = supabase.channel("shared-course-context-lock-" + courseId)
      .on("postgres_changes", { event: "*", schema: "public", table: "course_edit_locks", filter: "course_id=eq." + courseId }, () => { void refreshLock(); })
      .subscribe();
    const timer = window.setInterval(() => { void refreshLock(); }, 15000);
    void refreshLock();
    return () => { active = false; window.clearInterval(timer); void supabase.removeChannel(contextChannel); void supabase.removeChannel(lockChannel); };
  }, [courseId, currentUserId]);

  return <section className="authoring-panel">
    <div className="panel-eyebrow">SHARED COURSE MEMORY</div>
    <h2>Authoring context for the team</h2>
    <p className="panel-description">Keep course-specific decisions, agreed teaching approach, open tasks, and handover notes here. Relevant authorized staff see the same saved context for this course. This does not share personal AI chats.</p>
    {updatedByName && <p className="detail-muted">Last saved by {updatedByName}.</p>}
    <form className="authoring-form" action={saveSharedCourseContextAction}>
      <input type="hidden" name="courseId" value={courseId}/>
      <label>Shared notes and handover context<textarea ref={textAreaRef} name="sharedContext" rows={8} readOnly={lockedByOther} maxLength={12000} value={value} onChange={(event) => setValue(event.target.value)} placeholder={"Course decisions and scope\nTeaching methodology / CLST alignment\nCurrent progress and latest saved state\nOutstanding tasks / handover notes"} /></label>
      <button className="button-primary" type="submit" disabled={lockedByOther}>Save shared context <span>↗</span></button>
    </form>
  </section>;
}
