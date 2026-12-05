import { supabase } from "@/lib/supabase";

/** Must match the bucket settings in supabase/migrations/004_admin_crud.sql and 010. */
export type ImageBucket = "products" | "categories" | "site"; // "site": migration 010
export const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export function isAllowedImage(file: File): boolean {
  return (IMAGE_MIME_TYPES as readonly string[]).includes(file.type);
}

/** Uploads to `<bucket>/<uuid>.<ext>` and returns the public URL. */
export async function uploadImage(bucket: ImageBucket, file: File): Promise<string> {
  if (!isAllowedImage(file)) throw new Error("Unsupported image type.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Max image size is 4MB.");

  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(`Image upload failed: ${error.message}`);

  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** Best-effort removal of files that live in our bucket; other URLs are ignored. */
export async function removeImages(bucket: ImageBucket, urls: (string | null | undefined)[]) {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const paths = urls
    .filter((u): u is string => !!u && u.includes(marker))
    .map((u) => decodeURIComponent(u.split(marker)[1].split("?")[0]));
  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(bucket).remove(paths);
  if (error) console.warn("[storage] could not remove old images", error.message);
}
