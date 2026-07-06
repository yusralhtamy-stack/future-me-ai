import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

const PRIMARY_MODEL = "fal-ai/flux-pro/kontext";
const FALLBACK_MODEL = "fal-ai/flux-pro/kontext/max";
const FAL_BASE = "https://fal.run";

interface FalResponse {
  images?: Array<{ url: string; width: number; height: number; content_type?: string }>;
  detail?: string;
  error?: string;
}

export class FalAIProvider implements AIProvider {
  name = "falai";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    const apiKey = process.env.FAL_KEY ?? process.env.FAL_API_KEY;

    if (!apiKey) {
      return { success: false, error: "FAL_KEY is not set", provider: this.name, model: PRIMARY_MODEL, generationTime: 0 };
    }

    const imageUrl = `data:image/jpeg;base64,${request.referenceImageBase64}`;

    const tryModel = async (model: string): Promise<FalResponse & { _status: number }> => {
      const res = await fetch(`${FAL_BASE}/${model}`, {
        method: "POST",
        headers: {
          "Authorization": `Key ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: request.prompt,
          image_url: imageUrl,
          num_images: 1,
          guidance_scale: 2.5,
          num_inference_steps: 28,
          output_format: "jpeg",
          output_quality: 95,
          safety_tolerance: "2",
          image_size: "portrait_4_3",
        }),
        signal: AbortSignal.timeout(240_000),
      });
      const body = await res.json() as FalResponse;
      return { ...body, _status: res.status };
    };

    try {
      let data = await tryModel(PRIMARY_MODEL);

      // If primary fails with a non-auth error, try the max variant once
      if (data._status !== 200 && data._status !== 422) {
        console.warn(`[fal.ai] ${PRIMARY_MODEL} returned ${data._status}, retrying with ${FALLBACK_MODEL}`);
        data = await tryModel(FALLBACK_MODEL);
      }

      if (data._status !== 200) {
        const errMsg = data.detail ?? data.error ?? `fal.ai error ${data._status}`;
        return { success: false, error: errMsg, provider: this.name, model: PRIMARY_MODEL, generationTime: Date.now() - start };
      }

      const resultUrl = data.images?.[0]?.url;
      if (!resultUrl) {
        return { success: false, error: "fal.ai returned no image URL", provider: this.name, model: PRIMARY_MODEL, generationTime: Date.now() - start };
      }

      const imgRes = await fetch(resultUrl, { signal: AbortSignal.timeout(60_000) });
      if (!imgRes.ok) {
        return { success: false, error: `Failed to download fal.ai result (${imgRes.status})`, provider: this.name, model: PRIMARY_MODEL, generationTime: Date.now() - start };
      }

      const imageBase64 = Buffer.from(await imgRes.arrayBuffer()).toString("base64");

      return {
        success: true,
        imageBase64,
        provider: this.name,
        model: PRIMARY_MODEL,
        generationTime: Date.now() - start,
        preservesIdentity: true,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "fal.ai request failed";
      console.error("[fal.ai] error:", message);
      return { success: false, error: message, provider: this.name, model: PRIMARY_MODEL, generationTime: Date.now() - start };
    }
  }
}
