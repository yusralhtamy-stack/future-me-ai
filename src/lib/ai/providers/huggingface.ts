import { InferenceClient } from "@huggingface/inference";
import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

const MODEL = "timbrooks/instruct-pix2pix";
// HuggingFace's new router URL for their own serverless inference
const HF_ENDPOINT = `https://router.huggingface.co/hf-inference/models/${MODEL}`;

export class HuggingFaceProvider implements AIProvider {
  name = "huggingface";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    const apiKey = process.env.HUGGINGFACE_API_KEY;

    if (!apiKey) {
      return { success: false, error: "HUGGINGFACE_API_KEY is not set", provider: this.name, model: MODEL, generationTime: 0 };
    }

    try {
      const hf = new InferenceClient(apiKey);

      const imageBlob = new Blob([Buffer.from(request.referenceImageBase64, "base64")], { type: "image/jpeg" });

      // Use endpointUrl to bypass HF's provider-mapping check (timbrooks/instruct-pix2pix
      // has no registered provider but IS hosted on hf-inference via the router).
      const resultBlob = await hf.imageToImage({
        endpointUrl: HF_ENDPOINT,
        inputs: imageBlob,
        parameters: {
          prompt: request.prompt,
          negative_prompt: request.negativePrompt ?? "",
          num_inference_steps: 25,
          image_guidance_scale: 1.5,
          guidance_scale: 7.5,
        },
      });

      const imageBase64 = Buffer.from(await resultBlob.arrayBuffer()).toString("base64");
      return {
        success: true,
        imageBase64,
        provider: this.name,
        model: MODEL,
        generationTime: Date.now() - start,
      };
    } catch (err) {
      const cause = (err instanceof Error && (err as NodeJS.ErrnoException).cause) instanceof Error
        ? `: ${((err as NodeJS.ErrnoException).cause as Error).message}`
        : "";
      const message = err instanceof Error ? `${err.message}${cause}` : "HuggingFace generation failed";
      console.error("[HuggingFace] Error:", message);
      return { success: false, error: message, provider: this.name, model: MODEL, generationTime: Date.now() - start };
    }
  }
}
