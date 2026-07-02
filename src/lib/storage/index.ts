import { supabaseAdmin } from "@/lib/db/supabase";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";

const BUCKET_ORIGINALS = "originals";
const BUCKET_GENERATED = "generated";

export async function uploadOriginalImage(
  base64: string,
  userId: string | null
): Promise<string | null> {
  try {
    const buffer = Buffer.from(base64, "base64");
    const optimized = await sharp(buffer).resize(1024, 1024, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();

    const path = `${userId ?? "anonymous"}/${uuidv4()}.jpg`;
    const { error } = await supabaseAdmin.storage.from(BUCKET_ORIGINALS).upload(path, optimized, {
      contentType: "image/jpeg",
      cacheControl: "3600",
    });

    if (error) { console.error("uploadOriginalImage error:", error); return null; }

    const { data } = supabaseAdmin.storage.from(BUCKET_ORIGINALS).getPublicUrl(path);
    return data.publicUrl;
  } catch (err) {
    console.error("uploadOriginalImage error:", err);
    return null;
  }
}

export async function uploadGeneratedImage(
  base64OrUrl: string,
  userId: string | null,
  isUrl = false
): Promise<string | null> {
  try {
    let buffer: Buffer;

    if (isUrl) {
      const res = await fetch(base64OrUrl);
      buffer = Buffer.from(await res.arrayBuffer());
    } else {
      buffer = Buffer.from(base64OrUrl, "base64");
    }

    const optimized = await sharp(buffer).resize(1024, 1024, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 95 }).toBuffer();

    const path = `${userId ?? "anonymous"}/${uuidv4()}.jpg`;
    const { error } = await supabaseAdmin.storage.from(BUCKET_GENERATED).upload(path, optimized, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
    });

    if (error) { console.error("uploadGeneratedImage error:", error); return null; }

    const { data } = supabaseAdmin.storage.from(BUCKET_GENERATED).getPublicUrl(path);
    return data.publicUrl;
  } catch (err) {
    console.error("uploadGeneratedImage error:", err);
    return null;
  }
}

export async function deleteStorageFile(bucket: string, path: string): Promise<void> {
  await supabaseAdmin.storage.from(bucket).remove([path]);
}

export async function getImageAsBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    const buffer = await res.arrayBuffer();
    return Buffer.from(buffer).toString("base64");
  } catch {
    return null;
  }
}
