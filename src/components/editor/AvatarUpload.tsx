import { useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AVATAR_MAX, AVATAR_TYPES, isAvatarType } from "@/lib/avatar";

/** Shrinks the photo to at most 400×400 and re-encodes it as WebP so public pages stay light. */
async function shrink(file: File): Promise<Blob | null> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, AVATAR_MAX / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.82));
    return blob && blob.type === "image/webp" ? blob : null;
  } catch {
    return null;
  }
}

export function AvatarUpload({ userId, profileId, url, onDone }: { userId: string; profileId: string; url: string | null; onDone: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file: File) => {
    if (!isAvatarType(file.type)) { toast.error("Please choose a JPG, PNG or WebP photo."); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error("Please choose a photo under 10 MB."); return; }
    setBusy(true);
    const small = await shrink(file);
    const body: Blob = small ?? file;
    const type = small ? "image/webp" : file.type;
    const path = `${userId}/avatar-${Date.now()}.${AVATAR_TYPES[type]}`;
    const up = await supabase.storage.from("avatars").upload(path, body, { contentType: type, upsert: true });
    if (up.error) { setBusy(false); toast.error("Upload failed. Please try again."); return; }
    const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", profileId);
    setBusy(false);
    if (error) { toast.error("Couldn't save your photo."); return; }
    toast.success("Photo updated");
    onDone();
  };
  return (
    <div className="flex items-center gap-4">
      {url ? (
        <img src={url} alt="Your profile photo" width={64} height={64} className="h-16 w-16 rounded-full object-cover shadow-[0_0_0_3px_var(--accent)]" />
      ) : (
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-lavender text-sm font-semibold text-lavender-ink" aria-hidden="true">Photo</div>
      )}
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="avatar-input" onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
      <Button type="button" variant="secondary" disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? "Uploading…" : url ? "Change photo" : "Upload photo"}
      </Button>
    </div>
  );
}
