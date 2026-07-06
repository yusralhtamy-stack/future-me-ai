import { HfInference } from "@huggingface/inference";
import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

const MODEL = "timbrooks/instruct-pix2pix";

export class HuggingFaceProvider implements AIProvider {
  name = "huggingface";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    const apiKey = process.env.HUGGINGFACE_API_KEY;

    if (!apiKey) {
      return { success: false, error: "HUGGINGFACE_API_KEY is not set", provider: this.name, model: MODEL, generationTime: 0 };
    }

    try {
      const hf = new HfInference(apiKey);

      const imageBuffer = Buffer.from(request.referenceImageBase64, "base64");
      const imageBlob = new Blob([imageBuffer], { type: "image/jpeg" });

      const resultBlob = await hf.imageToImage({
        model: MODEL,
        inputs: imageBlob,
        parameters: {
          prompt: request.prompt,
          negative_prompt: request.negativePrompt ?? "",
          num_inference_steps: 25,
          image_guidance_scale: 1.5,
          guidance_scale: 7.5,
        },
      });

      const arrayBuffer = await resultBlob.arrayBuffer();
      const imageBase64 = Buffer.from(arrayBuffer).toString("base64");

      return {
        success: true,
        imageBase64,
        provider: this.name,
        model: MODEL,
        generationTime: Date.now() - start,
      };
    } catch (err) {
      const cause = err instanceof Error && (err as NodeJS.ErrnoException).cause;
      const causeMsg = cause instanceof Error ? `: ${cause.message}` : "";
      const message = err instanceof Error ? `${err.message}${causeMsg}` : "HuggingFace generation failed";
      console.error("[HuggingFace] Error:", message, err);
      return { success: false, error: message, provider: this.name, model: MODEL, generationTime: Date.now() - start };
    }
  }
}
