import OpenAI from "openai";
import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

export class OpenAIProvider implements AIProvider {
  name = "openai";
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();

    try {
      const imageBuffer = Buffer.from(request.referenceImageBase64, "base64");
      const file = new File([imageBuffer], "photo.jpg", { type: "image/jpeg" });

      const response = await this.client.images.edit({
        model: "gpt-image-1",
        image: file,
        prompt: request.prompt,
        size: "1024x1024",
        quality: "high",
        n: 1,
      });

      const imageData = response.data?.[0];
      if (!imageData) {
        return {
          success: false,
          error: "No image returned from OpenAI",
          provider: this.name,
          model: "gpt-image-1",
          generationTime: Date.now() - start,
        };
      }

      return {
        success: true,
        imageUrl: imageData.url ?? undefined,
        imageBase64: imageData.b64_json ?? undefined,
        provider: this.name,
        model: "gpt-image-1",
        generationTime: Date.now() - start,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "OpenAI image generation failed";
      return {
        success: false,
        error: message,
        provider: this.name,
        model: "gpt-image-1",
        generationTime: Date.now() - start,
      };
    }
  }
}
