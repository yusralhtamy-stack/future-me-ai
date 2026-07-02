import { supabaseAdmin } from "../supabase";
import type { GeneratedImage, GenerationStatus } from "@/types";

export async function createGeneratedImage(data: {
  userId: string | null;
  sessionId: string;
  careerId: string;
  originalImageUrl: string;
  prompt: string;
  childName?: string;
}): Promise<GeneratedImage | null> {
  const { data: image, error } = await supabaseAdmin
    .from("generated_images")
    .insert({
      user_id: data.userId,
      session_id: data.sessionId,
      career_id: data.careerId,
      original_image_url: data.originalImageUrl,
      prompt: data.prompt,
      child_name: data.childName ?? null,
      status: "pending",
    })
    .select(`*, career:careers(*)`)
    .single();

  if (error) { console.error("createGeneratedImage error:", error); return null; }
  return mapImage(image);
}

export async function updateGeneratedImage(
  id: string,
  data: {
    status: GenerationStatus;
    generatedImageUrl?: string;
    errorMessage?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await supabaseAdmin
    .from("generated_images")
    .update({
      status: data.status,
      generated_image_url: data.generatedImageUrl,
      error_message: data.errorMessage,
      metadata: data.metadata ?? {},
      completed_at: data.status === "completed" || data.status === "failed" ? new Date().toISOString() : null,
    })
    .eq("id", id);
}

export async function getGeneratedImageById(id: string): Promise<GeneratedImage | null> {
  const { data, error } = await supabaseAdmin
    .from("generated_images")
    .select(`*, career:careers(*)`)
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return mapImage(data);
}

export async function getUserImages(userId: string, limit = 20, offset = 0): Promise<GeneratedImage[]> {
  const { data, error } = await supabaseAdmin
    .from("generated_images")
    .select(`*, career:careers(*)`)
    .eq("user_id", userId)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error || !data) return [];
  return data.map(mapImage);
}

export async function deleteGeneratedImage(id: string): Promise<void> {
  await supabaseAdmin.from("generated_images").delete().eq("id", id);
}

function mapImage(raw: Record<string, unknown>): GeneratedImage {
  return {
    id: raw.id as string,
    userId: raw.user_id as string | null,
    sessionId: raw.session_id as string,
    careerId: raw.career_id as string,
    career: raw.career as GeneratedImage["career"],
    originalImageUrl: raw.original_image_url as string,
    generatedImageUrl: raw.generated_image_url as string,
    prompt: raw.prompt as string,
    status: raw.status as GenerationStatus,
    metadata: (raw.metadata as GeneratedImage["metadata"]) ?? {},
    createdAt: raw.created_at as string,
  };
}
