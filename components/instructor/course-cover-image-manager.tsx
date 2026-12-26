"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const bucket = "iprotracks-course-images";
const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const maxBytes = 5 * 1024 * 1024;

export default function CourseCoverImageManager({ courseId, currentImage }: { courseId: string; currentImage: string | null }) {
  const [image, setImage] = useState(currentImage || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState<"upload" | "save" | "">("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const supabase = createClient();

  async function upload(file?: File) {
    if (!file) return;
    if (!allowedTypes.includes(file.type)) {
      setMessage("Choose a JPG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > maxBytes) {
      setMessage("Image must be 5 MB or smaller.");
      return;
    }

    setBusy(true);
    setPhase("upload");
    setMessage("");
    try {
      const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
      const path = courseId + "/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });
      if (uploadError) throw uploadError;

      setPhase("save");
      const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path);
      const publicUrl = publicData.publicUrl;
      const { data: updated, error: updateError } = await supabase
        .from("courses")
        .update({ image: publicUrl, updated_at: new Date().toISOString() })
        .eq("id", courseId);
      if (updateError) throw updateError;
      

      setImage(publicUrl);
      setPreviewFailed(false);
      setMessage("Course cover image saved successfully.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Image upload failed. Please try again.");
    } finally {
      setBusy(false);
      setPhase("");
    }
  }

  return (
    <section className="authoring-panel course-cover-image-panel">
      <div className="panel-eyebrow">COURSE VISUAL</div>
      <h2>Course cover image</h2>
      <p className="panel-description">Upload a cover image for this course. JPG, PNG, WebP, or GIF · maximum 5 MB.</p>
      {image && !previewFailed ? <img src={image} alt="Current course cover" onLoad={() => setPreviewFailed(false)} onError={() => setPreviewFailed(true)} style={{ display: "block", width: "100%", maxWidth: 560, maxHeight: 300, objectFit: "contain", background: "#f5efe6", borderRadius: 12, marginBottom: 16 }} /> : <div className="course-image-preview-fallback" role="status"><strong>{previewFailed ? "Image preview could not be displayed" : "No cover image has been added yet."}</strong><p>{previewFailed ? "The image file or its format may be unsupported. Try a JPG or WebP image." : "Choose an image file to add a course cover."}</p></div>}
      <label className="authoring-form">Choose cover image<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(event) => { void upload(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
      <p role="status" aria-live="polite">{busy ? (phase === "upload" ? "Uploading image to storage…" : "Saving image to course…") : message}</p>
    </section>
  );
}