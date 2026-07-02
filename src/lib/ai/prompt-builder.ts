import type { Career } from "@/types";

export const DEFAULT_NEGATIVE_PROMPT = [
  "deformed", "ugly", "blurry", "bad quality", "distorted face",
  "multiple faces", "bad anatomy", "bad hands", "extra limbs",
  "missing limbs", "text", "watermark", "logo", "cartoon", "anime",
  "painting", "3d render", "overexposed", "underexposed",
  "artifacts", "noise", "pixelated", "low resolution",
].join(", ");

export function buildNegativePrompt(): string {
  return DEFAULT_NEGATIVE_PROMPT;
}

/**
 * Prompt for identity-preserving models (fal.ai pipeline: age-modify → PuLID).
 * Age transformation is handled upstream by age-modify, so this prompt ONLY
 * describes the professional scene — never the face or age.
 */
export function buildCareerPrompt(career: Career, childContext?: string): string {
  const accessories = career.accessories.join(", ");

  return `Photorealistic professional portrait of a ${career.nameEn}.
${career.promptTemplate}.
Wearing ${accessories}.
${career.environment} background.
High-end studio photography, professional soft-box lighting, sharp focus, natural skin texture, 8K resolution.${childContext ? `\nContext: ${childContext}` : ""}`;
}

/**
 * Prompt for text-only models (OpenAI gpt-image-1, Stability SDXL, Pollinations).
 * Describes face features explicitly since these models have no face-identity injection.
 */
export function buildCareerPromptFallback(career: Career, childContext?: string): string {
  const accessories = career.accessories.join(", ");

  return `Professional portrait photo of a young adult dressed as a ${career.nameEn}.

FACE IDENTITY — HIGHEST PRIORITY — DO NOT CHANGE:
- Preserve the person's exact face from the reference photo
- Keep the same eyes: exact shape, color, size, and expression
- Keep the same nose: exact shape and proportion
- Keep the same mouth and lips: exact shape and smile
- Keep the same skin tone, skin texture, and complexion exactly
- Keep the same facial bone structure and proportions
- The person must be instantly recognizable as the same individual, aged to late 20s

COMPOSITION:
- Tight head-and-shoulders portrait, face centered and front-facing
- Natural smile matching the reference photo
- Face fills the upper 55% of the frame
- Sharp focus on the face — crystal clear, never blurry

CAREER OUTFIT (dress only, never alter the face):
- Wearing: ${accessories}
- Background: ${career.environment}
- ${career.promptTemplate}

TECHNICAL QUALITY:
- Photorealistic, 4K portrait photography
- Warm professional lighting with soft shadows
- Natural skin texture, sharp eyes, sharp facial details
- No text, no watermarks
${childContext ? `\nContext: ${childContext}` : ""}`;
}

export function buildCareerPromptAr(career: Career): string {
  return `صورة احترافية فائقة الواقعية لشخص بالغ في العشرينيات يعمل ${career.nameAr}.

المهنة: ${career.promptTemplate}
الملابس: ${career.accessories.join("، ")}
البيئة: ${career.environment}

جودة تصوير احترافية عالية، إضاءة ناعمة، تفاصيل دقيقة للوجه، دقة 8K.`;
}
