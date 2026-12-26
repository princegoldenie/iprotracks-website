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

      const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path);
      const publicUrl = publicData.publicUrl;
      const { data: updated, error: updateError } = await supabase
        .from("courses")
        .update({ image: publicUrl, updated_at: new Date().toISOString() })
        .eq("id", courseId)
        .select("id")
        .maybeSingle();
      if (updateError) throw updateError;
      if (!updated) throw new Error("Course image was uploaded, but the course could not be updated. Check your permissions.");

      setImage(publicUrl);
      setMessage("Course cover image saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Image upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="authoring-panel course-cover-image-panel">
      <div className="panel-eyebrow">COURSE VISUAL</div>
      <h2>Course cover image</h2>
      <p className="panel-description">Upload a cover image for this course. JPG, PNG, WebP, or GIF · maximum 5 MB.</p>
      {image ? <img src={image} alt="Current course cover" style={{ display: "block", width: "100%", maxWidth: 560, maxHeight: 300, objectFit: "cover", borderRadius: 12, marginBottom: 16 }} /> : <div className="catalog-empty catalog-empty-small"><p>No cover image has been added yet.</p></div>}
      <label className="authoring-form">Choose cover image<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(event) => { void upload(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
      <p role="status" aria-live="polite">{busy ? "Uploading and saving image…" : message}</p>
    </section>
  );
}