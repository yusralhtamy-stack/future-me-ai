import { fal } from "@fal-ai/client";
import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

const DEFAULT_NEGATIVE = [
  "adult", "man", "woman", "grown up", "teenager", "aged", "older", "mature",
  "beard", "mustache", "stubble", "wrinkles", "adult face", "mature face", "adult features",
  "different person", "different face", "changed identity", "wrong age", "wrong gender",
  "deformed", "ugly", "blurry", "bad quality", "distorted face",
  "multiple faces", "bad anatomy", "bad hands", "extra limbs", "missing limbs",
  "text", "watermark", "logo",
  "overexposed", "underexposed", "artifacts", "noise", "pixelated", "low resolution",
  "ghost face", "face overlay", "double face",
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

export class FalAIProvider implements AIProvider {
  name = "falai";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    initFal();

    try {
      // ── 1. Upload reference image ─────────────────────────────────────────
      const uploadedUrl = await uploadToFal(request.referenceImageBase64);

      // ── 2. CodeFormer: restore blurry/noisy faces (optional) ─────────────
      const faceUrl = request.shouldEnhanceFace
        ? await enhanceWithCodeFormer(uploadedUrl)
        : uploadedUrl;

      // ── 3a. Primary: FLUX Dev image-to-image ─────────────────────────────
      // Modifies the actual pixels of the child's photo — adds career outfit
      // and changes the background while keeping the child's face and age.
      // This is fundamentally different from PuLID: it edits the existing image
      // instead of generating a new person, so the child's appearance is
      // preserved in pixel-space rather than via face embeddings.
      try {
        console.log("[FalAI] Running FLUX Dev image-to-image (identity-preserving)…");
        const fluxResult = await fal.subscribe("fal-ai/flux/dev/image-to-image", {
          input: {
            image_url: faceUrl,
            prompt: request.prompt,
            strength: 0.55,
            guidance_scale: 3.5,
            num_inference_steps: 28,
            num_images: 1,
            output_format: "jpeg",
          },
        });

        const fluxUrl = (fluxResult.data as { images: { url: string }[] }).images[0]?.url;
        if (!fluxUrl) throw new Error("FLUX I2I returned no image URL");

        console.log("[FalAI] FLUX Dev I2I succeeded:", fluxUrl);
        return {
          success: true,
          imageBase64: await fetchBase64(fluxUrl),
          provider: this.name,
          model: "flux-dev-i2i",
          generationTime: Date.now() - start,
          preservesIdentity: true,
        };
      } catch (err) {
        console.warn("[FalAI] FLUX Dev I2I failed, falling back to PuLID:", err);
      }

      // ── 3b. Secondary: PuLID — child face as identity reference ──────────
      // Extracts face embeddings from the uploaded photo and injects them into
      // the generation. More steps than before for better identity fidelity.
      try {
        console.log("[FalAI] Running PuLID with child face reference…");
        const pulidResult = await fal.subscribe("fal-ai/pulid", {
          input: {
            reference_images: [{ image_url: faceUrl }],
            prompt: request.prompt,
            negative_prompt: request.negativePrompt ?? DEFAULT_NEGATIVE,
            guidance_scale: 4.0,
            id_scale: 1.0,
            image_size: "portrait_4_3",
            mode: "fidelity",
            num_inference_steps: 25,
            num_images: 1,
          },
        });

        const pulidUrl = (pulidResult.data as { images: { url: string }[] }).images[0]?.url;
        if (!pulidUrl) throw new Error("PuLID returned no image URL");

        console.log("[FalAI] PuLID succeeded:", pulidUrl);
        return {
          success: true,
          imageBase64: await fetchBase64(pulidUrl),
          provider: this.name,
          model: "pulid",
          generationTime: Date.now() - start,
          preservesIdentity: true,
        };
      } catch (err) {
        console.warn("[FalAI] PuLID failed, falling back to IP-Adapter FaceID:", err);
      }

      // ── 3c. Final fallback: IP-Adapter FaceID SDXL ───────────────────────
      console.log("[FalAI] Running IP-Adapter FaceID with child face reference…");
      const fallback = await fal.subscribe("fal-ai/ip-adapter-face-id", {
        input: {
          face_image_url: faceUrl,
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
        imageBase64: await fetchBase64(
          (fallback.data as { image: { url: string } }).image.url
        ),
        provider: this.name,
        model: "ip-adapter-faceid",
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
        preservesIdentity: false,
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
    return fetchBase64((result.data as { image: { url: string } }).image.url);
  } catch (err) {
    console.warn("[FalAI] Real-ESRGAN upscaling failed:", err);
    return base64;
  }
}
