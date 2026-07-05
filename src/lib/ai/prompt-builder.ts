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
 * Optimised for a clean front-facing portrait so the face composite can detect
 * the generated face and replace it precisely with the original photo's face.
 */
export function buildCareerPromptFallback(career: Career, _childContext?: string): string {
  const accessories = career.accessories.join(", ");

  return `Photorealistic professional portrait of a ${career.nameEn} in their late 20s.
${career.promptTemplate}.
Wearing ${accessories}.
${career.environment} background.
Head-and-shoulders close-up, face centered and front-facing, direct eye contact, natural confident expression.
Face clearly visible, no face covering, sharp focus on face, professional studio lighting, soft shadows, 4K.
No text, no watermarks, no cartoon, no illustration.`;
}

export function buildCareerPromptAr(career: Career): string {
  return `صورة احترافية فائقة الواقعية لشخص بالغ في العشرينيات يعمل ${career.nameAr}.

المهنة: ${career.promptTemplate}
الملابس: ${career.accessories.join("، ")}
البيئة: ${career.environment}

جودة تصوير احترافية عالية، إضاءة ناعمة، تفاصيل دقيقة للوجه، دقة 8K.`;
}
