import { fal } from "@fal-ai/client";
import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

const DEFAULT_NEGATIVE = [
  "deformed", "ugly", "blurry", "bad quality", "distorted face",
  "multiple faces", "bad anatomy", "bad hands", "extra limbs",
  "missing limbs", "text", "watermark", "logo", "cartoon", "anime",
  "painting", "3d render", "overexposed", "underexposed",
  "artifacts", "noise", "pixelated", "low resolution",
].join(", ");

function initFal(): void {
  if (!process.env.FAL_KEY && process.env.FAL_API_KEY) {
    fal.config({ credentials: process.env.FAL_API_KEY });
  }
}

async function uploadToFal(base64: string): Promise<string> {
  const file = new File(
    [Buffer.from(base64, "base64")],
    "reference.jpg",
    { type: "image/jpeg" }
  );
  return fal.storage.upload(file);
}

async function fetchBase64(url: string): Promise<string> {
  const res = await fetch(url);
  return Buffer.from(await res.arrayBuffer()).toString("base64");
}

/**
 * CodeFormer face restoration — sharpens and denoises low-quality or blurry
 * faces while keeping fidelity=0.7 (balances quality vs identity).
 * only_center_face: true avoids touching non-face regions.
 * Returns the restored image URL, or the original URL on failure.
 */
async function enhanceWithCodeFormer(imageUrl: string): Promise<string> {
  try {
    console.log("[FalAI] Running CodeFormer face restoration…");
    const result = await fal.subscribe("fal-ai/codeformer", {
      input: {
        image_url: imageUrl,
        fidelity: 0.7,
        face_upscale: false,
        only_center_face: true,
        upscale_factor: 1,
      },
    });
    const url = result.data.image.url;
    console.log("[FalAI] CodeFormer done:", url);
    return url;
  } catch (err) {
    console.warn("[FalAI] CodeFormer failed, keeping original:", err);
    return imageUrl;
  }
}

/**
 * Age-modify: transforms any face to an adult (target_age 28) while
 * explicitly preserving identity (preserve_identity: true).
 * This is the core identity bridge — child → adult with same features.
 * Returns the aged image URL, or the original URL on failure.
 */
async function ageToAdult(imageUrl: string): Promise<string> {
  try {
    console.log("[FalAI] Running age-modify (child → adult 28)…");
    const result = await fal.subscribe("fal-ai/image-apps-v2/age-modify", {
      input: {
        image_url: imageUrl,
        target_age: 28,
        preserve_identity: true,
      },
    });
    const url = result.data.images[0]?.url;
    if (!url) throw new Error("age-modify returned no URL");
    console.log("[FalAI] Age-modify done:", url);
    return url;
  } catch (err) {
    console.warn("[FalAI] Age-modify failed, using original face for generation:", err);
    return imageUrl;
  }
}

export class FalAIProvider implements AIProvider {
  name = "falai";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    initFal();

    try {
      // ── 1. Upload reference image ─────────────────────────────────────────────
      const uploadedUrl = await uploadToFal(request.referenceImageBase64);

      // ── 2. CodeFormer: restore blurry/noisy faces (optional) ─────────────────
      const restoredUrl = request.shouldEnhanceFace
        ? await enhanceWithCodeFormer(uploadedUrl)
        : uploadedUrl;

      // ── 3. Age-modify: child → adult while preserving facial identity ─────────
      // This extracts the facial geometry, skin tone, and features and re-renders
      // them at age 28, giving PuLID a same-person adult reference instead of a child.
      const adultFaceUrl = await ageToAdult(restoredUrl);

      // ── 4a. Primary: PuLID (FLUX.1-based, highest identity fidelity) ──────────
      try {
        console.log("[FalAI] Running PuLID with adult face reference…");
        const result = await fal.subscribe("fal-ai/pulid", {
          input: {
            reference_images: [{ image_url: adultFaceUrl }],
            prompt: request.prompt,
            negative_prompt: request.negativePrompt ?? DEFAULT_NEGATIVE,
            guidance_scale: 4.0,
            id_scale: 1.0,
            image_size: "portrait_4_3",
            mode: "fidelity",
            num_inference_steps: 8,
            num_images: 1,
          },
        });

        const url = result.data.images[0]?.url;
        if (!url) throw new Error("PuLID returned no image URL");

        return {
          success: true,
          imageBase64: await fetchBase64(url),
          provider: this.name,
          model: "age-modify+pulid",
          generationTime: Date.now() - start,
          preservesIdentity: true,
        };
      } catch (err) {
        console.warn("[FalAI] PuLID failed, falling back to IP-Adapter FaceID:", err);
      }

      // ── 4b. Fallback: IP-Adapter FaceID SDXL ────────────────────────────────
      console.log("[FalAI] Running IP-Adapter FaceID with adult face reference…");
      const fallback = await fal.subscribe("fal-ai/ip-adapter-face-id", {
        input: {
          face_image_url: adultFaceUrl,
          prompt: request.prompt,
          negative_prompt: request.negativePrompt ?? DEFAULT_NEGATIVE,
          guidance_scale: 7.5,
          num_inference_steps: 40,
          model_type: "SDXL-v2-plus",
          num_samples: 4,
        },
      });

      return {
        success: true,
        imageBase64: await fetchBase64(fallback.data.image.url),
        provider: this.name,
        model: "age-modify+ip-adapter-faceid",
        generationTime: Date.now() - start,
        preservesIdentity: true,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "fal.ai generation failed",
        provider: this.name,
        model: "falai",
        generationTime: Date.now() - start,
        preservesIdentity: true,
      };
    }
  }
}

/**
 * 2× Real-ESRGAN upscale with GFPGAN face restoration.
 * Returns original base64 unchanged if upscaling fails.
 */
export async function upscaleWithRealESRGAN(base64: string): Promise<string> {
  initFal();
  try {
    const imageUrl = await uploadToFal(base64);
    const result = await fal.subscribe("fal-ai/esrgan", {
      input: {
        image_url: imageUrl,
        scale: 2,
        face: true,
        model: "RealESRGAN_x2plus",
        output_format: "jpeg",
      },
    });
    return fetchBase64(result.data.image.url);
  } catch (err) {
    console.warn("[FalAI] Real-ESRGAN upscaling failed:", err);
    return base64;
  }
}
