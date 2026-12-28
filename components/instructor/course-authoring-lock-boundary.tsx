"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

export default function CourseAuthoringLockBoundary({ courseId, userId, initiallyLockedByOther, children }: { courseId: string; userId: string; initiallyLockedByOther: boolean; children: ReactNode }) {
  const [lockedByOther, setLockedByOther] = useState(initiallyLockedByOther);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    async function refresh() {
      const { data } = await supabase.from("course_edit_locks").select("editor_id,expires_at").eq("course_id", courseId).maybeSingle();
      if (!active) return;
      setLockedByOther(Boolean(data && data.editor_id !== userId && new Date(data.expires_at).getTime() > Date.now()));
    }
    const channel = supabase.channel("course-authoring-boundary-" + courseId)
      .on("postgres_changes", { event: "*", schema: "public", table: "course_edit_locks", filter: "course_id=eq." + courseId }, () => { void refresh(); })
      .subscribe();
    const timer = window.setInterval(() => { void refresh(); }, 15000);
    void refresh();
    return () => { active = false; window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [courseId, userId]);

  return <fieldset disabled={lockedByOther} className="course-edit-locked-fieldset" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>{children}</fieldset>;
}
