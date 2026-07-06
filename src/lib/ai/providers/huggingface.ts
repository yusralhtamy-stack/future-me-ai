import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

// InstructPix2Pix: free image-editing model on HuggingFace.
// Takes the uploaded photo + a text instruction → edits it (changes outfit/bg, keeps face).
const MODEL = "timbrooks/instruct-pix2pix";
const API_URL = `https://api-inference.huggingface.co/models/${MODEL}`;

export class HuggingFaceProvider implements AIProvider {
  name = "huggingface";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    const apiKey = process.env.HUGGINGFACE_API_KEY;

    if (!apiKey) {
      return {
        success: false,
        error: "HUGGINGFACE_API_KEY is not set",
        provider: this.name,
        model: MODEL,
        generationTime: Date.now() - start,
      };
    }

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          // Wait up to 60s for model to load on free tier instead of returning 503
          "x-wait-for-model": "true",
        },
        body: JSON.stringify({
          inputs: request.referenceImageBase64,
          parameters: {
            prompt: request.prompt,
            negative_prompt: request.negativePrompt ?? "",
            num_inference_steps: 25,
            image_guidance_scale: 1.5,
            guidance_scale: 7.5,
          },
        }),
        signal: AbortSignal.timeout(120_000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        let errMsg = `HuggingFace error ${res.status}: ${errText}`;
        if (res.status === 503) errMsg = "Model is loading, please try again in 30 seconds";
        if (res.status === 429) errMsg = "Rate limit reached on free tier, please wait a moment";
        return { success: false, error: errMsg, provider: this.name, model: MODEL, generationTime: Date.now() - start };
      }

      const imageBase64 = Buffer.from(await res.arrayBuffer()).toString("base64");
      return {
        success: true,
        imageBase64,
        provider: this.name,
        model: MODEL,
        generationTime: Date.now() - start,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "HuggingFace generation failed";
      return { success: false, error: message, provider: this.name, model: MODEL, generationTime: Date.now() - start };
    }
  }
}
