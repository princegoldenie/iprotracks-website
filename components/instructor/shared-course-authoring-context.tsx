"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveSharedCourseContextAction } from "@/app/actions/course-authoring-context";

export default function SharedCourseAuthoringContext({ courseId, initialContext, initialUpdatedByName, readOnly }: { courseId: string; initialContext: string; initialUpdatedByName: string | null; readOnly: boolean }) {
  const [value, setValue] = useState(initialContext);
  const [updatedByName, setUpdatedByName] = useState(initialUpdatedByName);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("shared-course-context-" + courseId).on("postgres_changes", { event: "*", schema: "public", table: "course_authoring_context", filter: "course_id=eq." + courseId }, (event) => {
      const next = event.new as { shared_context?: string; updated_by?: string } | undefined;
      if (next && typeof next.shared_context === "string" && document.activeElement !== textAreaRef.current) {
        setValue(next.shared_context);
        setUpdatedByName(next.updated_by ? \"A relevant staff member\" : null);
      }
    }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [courseId]);
  return <section className="authoring-panel">
    <div className="panel-eyebrow">SHARED COURSE MEMORY</div>
    <h2>Authoring context for the team</h2>
    <p className="panel-description">Keep course-specific decisions, agreed teaching approach, open tasks, and handover notes here. Relevant authorized staff see the same saved context for this course. This does not share personal AI chats.</p>
    {updatedByName && <p className="detail-muted">Last saved by {updatedByName}.</p>}
    <form className="authoring-form" action={saveSharedCourseContextAction}>
      <input type="hidden" name="courseId" value={courseId}/>
      <label>Shared notes and handover context<textarea ref={textAreaRef} name="sharedContext" rows={8} readOnly={readOnly} maxLength={12000} value={value} onChange={(event) => setValue(event.target.value)} placeholder={"Course decisions and scope\nTeaching methodology / CLST alignment\nCurrent progress and latest saved state\nOutstanding tasks / handover notes"} /></label>
      <button className="button-primary" type="submit" disabled={readOnly}>Save shared context <span>↗</span></button>
    </form>
  </section>;
}
