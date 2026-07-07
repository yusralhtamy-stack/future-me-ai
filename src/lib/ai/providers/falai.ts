import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

// Primary: FLUX Kontext Pro (identity-preserving I2I)
// Fallback: FLUX Kontext Max (slower but higher quality)
const KONTEXT_MODEL     = "fal-ai/flux-pro/kontext";
const KONTEXT_MAX_MODEL = "fal-ai/flux-pro/kontext/max";
const ESRGAN_MODEL      = "fal-ai/real-esrgan";
const FAL_BASE          = "https://fal.run";

interface FalResponse {
  images?: Array<{ url: string; width: number; height: number }>;
  image?: { url: string };
  detail?: string;
  error?: string;
}

async function falPost(model: string, body: Record<string, unknown>, apiKey: string): Promise<FalResponse & { _status: number }> {
  const res = await fetch(`${FAL_BASE}/${model}`, {
    method: "POST",
    headers: { Authorization: `Key ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(240_000),
  });
  let json: FalResponse;
  try { json = await res.json() as FalResponse; } catch { json = {}; }
  return { ...json, _status: res.status };
}

async function downloadUrl(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  return Buffer.from(await res.arrayBuffer()).toString("base64");
}

async function upscaleWithEsrgan(imageUrl: string, apiKey: string): Promise<string | null> {
  try {
    const data = await falPost(ESRGAN_MODEL, {
      image_url: imageUrl,
      scale: 2,
      face_enhance: true,
    }, apiKey);
    const url = data.image?.url ?? data.images?.[0]?.url;
    if (!url) return null;
    return downloadUrl(url);
  } catch (e) {
    console.warn("[fal.ai] Real-ESRGAN failed:", e);
    return null;
  }
}

export class FalAIProvider implements AIProvider {
  name = "falai";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    const apiKey = process.env.FAL_KEY ?? process.env.FAL_API_KEY;

    if (!apiKey) {
      return { success: false, error: "FAL_KEY is not set", provider: this.name, model: KONTEXT_MODEL, generationTime: 0 };
    }

    const imageUrl = `data:image/jpeg;base64,${request.referenceImageBase64}`;

    const body = {
      prompt: request.prompt,
      image_url: imageUrl,
      num_images: 1,
      guidance_scale: 3.0,
      num_inference_steps: 30,
      output_format: "jpeg",
      output_quality: 95,
      safety_tolerance: "2",
      image_size: "portrait_4_3",
    };

    try {
      let data = await falPost(KONTEXT_MODEL, body, apiKey);

      // Retry with Max variant on non-auth errors
      if (data._status !== 200 && data._status !== 422) {
        console.warn(`[fal.ai] ${KONTEXT_MODEL} returned ${data._status}, trying Max variant`);
        data = await falPost(KONTEXT_MAX_MODEL, body, apiKey);
      }

      if (data._status !== 200) {
        return {
          success: false,
          error: data.detail ?? data.error ?? `fal.ai HTTP ${data._status}`,
          provider: this.name, model: KONTEXT_MODEL, generationTime: Date.now() - start,
        };
      }

      const resultUrl = data.images?.[0]?.url;
      if (!resultUrl) {
        return { success: false, error: "fal.ai returned no image URL", provider: this.name, model: KONTEXT_MODEL, generationTime: Date.now() - start };
      }

      // Download generated image
      let imageBase64 = await downloadUrl(resultUrl);

      // Post-process: Real-ESRGAN upscale with face enhancement
      const upscaled = await upscaleWithEsrgan(resultUrl, apiKey);
      if (upscaled) {
        imageBase64 = upscaled;
        console.log("[fal.ai] Real-ESRGAN upscale applied");
      }

      return {
        success: true,
        imageBase64,
        provider: this.name,
        model: KONTEXT_MODEL,
        generationTime: Date.now() - start,
        preservesIdentity: true,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "fal.ai request failed";
      console.error("[fal.ai] error:", message);
      return { success: false, error: message, provider: this.name, model: KONTEXT_MODEL, generationTime: Date.now() - start };
    }
  }
}
