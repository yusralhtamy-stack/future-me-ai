import { z } from "zod";
import { APP_CONFIG } from "@/config/app";

export const SUPPORTED_FORMATS = APP_CONFIG.supportedFormats;
export const MAX_SIZE = APP_CONFIG.maxUploadSizeBytes;

export const uploadSchema = z.object({
  imageBase64: z.string().min(100, "Image is required"),
  preprocessedBase64: z.string().min(100).optional(),
  careerId: z.string().min(1, "Career is required"),
  locale: z.enum(["en", "ar"]).default("en"),
  sessionId: z.string().min(1, "Session ID required"),
  childName: z.string().max(50).optional(),
  shouldEnhanceFace: z.boolean().optional(),
});

export type UploadInput = z.infer<typeof uploadSchema>;

export function validateImageFile(file: File): string | null {
  if (!(SUPPORTED_FORMATS as readonly string[]).includes(file.type)) {
    return `Unsupported format. Please use: ${SUPPORTED_FORMATS.join(", ")}`;
  }
  if (file.size > MAX_SIZE) {
    return `File too large. Maximum size: ${APP_CONFIG.maxUploadSizeMB}MB`;
  }
  return null;
}

export function validateBase64Image(base64: string): boolean {
  if (!base64 || base64.length < 100) return false;
  const cleanBase64 = base64.replace(/^data:image\/[a-z]+;base64,/, "");
  return /^[A-Za-z0-9+/=]+$/.test(cleanBase64);
}
