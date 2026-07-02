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
  // fal auto-reads FAL_KEY from process.env; reconfigure only if using the FAL_API_KEY alias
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

export class FalAIProvider implements AIProvider {
  name = "falai";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    initFal();

    try {
      const faceImageUrl = await uploadToFal(request.referenceImageBase64);

      // ── Primary: PuLID — FLUX.1-based, highest identity + photorealism ────
      try {
        const result = await fal.subscribe("fal-ai/pulid", {
          input: {
            reference_images: [{ image_url: faceImageUrl }],
            prompt: request.prompt,
            negative_prompt: request.negativePrompt ?? DEFAULT_NEGATIVE,
            guidance_scale: 4.0,
            id_scale: 1.0,
            image_size: "square_hd",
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
          model: "pulid",
          generationTime: Date.now() - start,
          preservesIdentity: true,
        };
      } catch (err) {
        console.warn("[FalAI] PuLID failed, falling back to IP-Adapter FaceID:", err);
      }

      // ── Fallback: IP-Adapter FaceID SDXL — ControlNet identity injection ──
      const fallback = await fal.subscribe("fal-ai/ip-adapter-face-id", {
        input: {
          face_image_url: faceImageUrl,
          prompt: request.prompt,
          negative_prompt: request.negativePrompt ?? DEFAULT_NEGATIVE,
          guidance_scale: 7.5,
          num_inference_steps: 40,
          model_type: "SDXL-v2-plus",
          num_samples: 4,
        },
      });

      const fallbackUrl = fallback.data.image.url;
      return {
        success: true,
        imageBase64: await fetchBase64(fallbackUrl),
        provider: this.name,
        model: "ip-adapter-faceid-sdxl",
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
