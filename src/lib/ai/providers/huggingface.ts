import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

const MODEL = "black-forest-labs/FLUX.1-schnell";
const API_URL = `https://router.huggingface.co/hf-inference/models/${MODEL}`;

export class HuggingFaceProvider implements AIProvider {
  name = "huggingface";
  isTextToImage = true;

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    const apiKey = process.env.HUGGINGFACE_API_KEY;

    if (!apiKey) {
      return { success: false, error: "HUGGINGFACE_API_KEY is not set", provider: this.name, model: MODEL, generationTime: 0 };
    }

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "x-wait-for-model": "true",
        },
        body: JSON.stringify({
          inputs: request.prompt,
          parameters: {
            num_inference_steps: 4,
            width: 768,
            height: 1024,
          },
        }),
        signal: AbortSignal.timeout(120_000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        let msg = `HuggingFace ${res.status}: ${errText}`;
        if (res.status === 503) msg = "Model is loading — please retry in 30s";
        if (res.status === 429) msg = "Rate limited on free tier — please wait a moment";
        return { success: false, error: msg, provider: this.name, model: MODEL, generationTime: Date.now() - start };
      }

      const imageBase64 = Buffer.from(await res.arrayBuffer()).toString("base64");
      return { success: true, imageBase64, provider: this.name, model: MODEL, generationTime: Date.now() - start };
    } catch (err) {
      const cause = (err instanceof Error && (err as NodeJS.ErrnoException).cause) instanceof Error
        ? `: ${((err as NodeJS.ErrnoException).cause as Error).message}` : "";
      const message = err instanceof Error ? `${err.message}${cause}` : "HuggingFace generation failed";
      console.error("[HuggingFace] fetch error:", message);
      return { success: false, error: message, provider: this.name, model: MODEL, generationTime: Date.now() - start };
    }
  }
}
