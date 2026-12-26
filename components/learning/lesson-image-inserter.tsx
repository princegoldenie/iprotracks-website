"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = { textareaId: string; courseId: string };
const bucket = "iprotracks-course-images";
const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const maxBytes = 5 * 1024 * 1024;

export default function LessonImageInserter({ textareaId, courseId }: Props) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const supabase = createClient();

  async function uploadImage(file?: File) {
    if (!file) return;
    if (!allowedTypes.includes(file.type)) { setError("Choose a JPG, PNG, WebP, or GIF image."); return; }
    if (file.size > maxBytes) { setError("Image must be 5 MB or smaller."); return; }
    setBusy(true); setError("");
    try {
      const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
      const path = courseId + "/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      setUrl(data.publicUrl);
      setError("Image uploaded. Add alternative text if desired, then select Insert into lesson.");
    } catch (e) { setError(e instanceof Error ? e.message : "Image upload failed. Please try again."); }
    finally { setBusy(false); }
  }

  function insertImage() {
    const trimmed = url.trim();
    if (!/^https:\/\/[^\s]+$/i.test(trimmed)) { setError("Enter a valid secure image URL (https://)."); return; }
    const textarea = document.getElementById(textareaId) as HTMLTextAreaElement | null;
    if (!textarea) { setError("Lesson content field was not found. Please reopen the editor."); return; }
    const markdown = `\n\n![${alt.trim() || "Lesson illustration"}](${trimmed})${caption.trim() ? `\n*${caption.trim()}*` : ""}\n\n`;
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? start;
    const next = textarea.value.slice(0, start) + markdown + textarea.value.slice(end);
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setter?.call(textarea, next);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.focus(); textarea.selectionStart = textarea.selectionEnd = start + markdown.length;
    setOpen(false); setUrl(""); setAlt(""); setCaption(""); setError("");
  }

  return <div className="lesson-image-inserter">
    <button type="button" className="lesson-image-inserter-toggle" onClick={() => setOpen((value) => !value)}>＋ Insert lesson image</button>
    {open && <div className="lesson-image-inserter-panel">
      <p>Upload an image or paste a secure image URL. The image is inserted at the cursor in lesson content.</p>
      <label>Upload image (JPG, PNG, WebP, GIF · max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(event) => { void uploadImage(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>
      <label>Image URL<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://.../lesson-image.webp" required/></label>
      <label>Alternative text<input value={alt} onChange={(event) => setAlt(event.target.value)} maxLength={250} placeholder="Describe the image for accessibility"/></label>
      <label>Caption (optional)<input value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={250} placeholder="A short image caption"/></label>
      {error && <small role="status" className="lesson-image-inserter-error">{error}</small>}
      <div className="lesson-image-inserter-actions"><button type="button" className="lesson-image-inserter-cancel" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><button type="button" className="lesson-image-inserter-insert" onClick={insertImage} disabled={busy || !url.trim()}>{busy ? "Uploading…" : "Insert into lesson"}</button></div>
    </div>}
  </div>;
}
