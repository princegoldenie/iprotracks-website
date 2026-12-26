"use client";

import { useState } from "react";

type Props = { textareaId: string };

export default function LessonImageInserter({ textareaId }: Props) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");

  function insertImage() {
    const trimmed = url.trim();
    if (!/^https:\/\/[^\s]+\.(png|jpe?g|gif|webp|svg)(\?[^\s]*)?$/i.test(trimmed) && !/^https:\/\/[^\s]+$/i.test(trimmed)) {
      setError("Enter a valid secure image URL (https://).");
      return;
    }
    const textarea = document.getElementById(textareaId) as HTMLTextAreaElement | null;
    if (!textarea) { setError("Lesson content field was not found. Please reopen the editor."); return; }
    const markdown = `\n\n![${alt.trim() || "Lesson illustration"}](${trimmed})${caption.trim() ? `\n*${caption.trim()}*` : ""}\n\n`;
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? start;
    const next = textarea.value.slice(0, start) + markdown + textarea.value.slice(end);
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setter?.call(textarea, next);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = start + markdown.length;
    setOpen(false); setUrl(""); setAlt(""); setCaption(""); setError("");
  }

  return <div className="lesson-image-inserter">
    <button type="button" className="lesson-image-inserter-toggle" onClick={() => setOpen((value) => !value)}>＋ Insert lesson image</button>
    {open && <div className="lesson-image-inserter-panel">
      <p>Add a relevant image at the cursor position in the lesson content. Use a secure image URL from your image host or storage.</p>
      <label>Image URL<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://.../lesson-image.webp" required/></label>
      <label>Alternative text<input value={alt} onChange={(event) => setAlt(event.target.value)} maxLength={250} placeholder="Describe the image for accessibility"/></label>
      <label>Caption (optional)<input value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={250} placeholder="A short image caption"/></label>
      {error && <small role="alert" className="lesson-image-inserter-error">{error}</small>}
      <div className="lesson-image-inserter-actions"><button type="button" className="lesson-image-inserter-cancel" onClick={() => setOpen(false)}>Cancel</button><button type="button" className="lesson-image-inserter-insert" onClick={insertImage}>Insert into lesson</button></div>
    </div>}
  </div>;
}
