import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

export class StabilityProvider implements AIProvider {
  name = "stability";
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.STABILITY_API_KEY ?? "";
  }

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    try {
      const formData = new FormData();
      const imageBuffer = Buffer.from(request.referenceImageBase64, "base64");
      const blob = new Blob([imageBuffer], { type: "image/jpeg" });
      formData.append("init_image", blob, "reference.jpg");
      formData.append("text_prompts[0][text]", request.prompt);
      formData.append("text_prompts[0][weight]", "1");
      formData.append("cfg_scale", "8");
      formData.append("image_strength", "0.35");
      formData.append("steps", "30");
      formData.append("samples", "1");

      const res = await fetch("https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/image-to-image", {
        method: "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${this.apiKey}` },
        body: formData,
      });

      if (!res.ok) {
        const error = await res.text();
        return { success: false, error, provider: this.name, model: "sdxl-1.0", generationTime: Date.now() - start };
      }

      const data = await res.json() as { artifacts: Array<{ base64: string }> };
      const base64 = data.artifacts?.[0]?.base64;
      if (!base64) {
        return { success: false, error: "No image returned", provider: this.name, model: "sdxl-1.0", generationTime: Date.now() - start };
      }

      return { success: true, imageBase64: base64, provider: this.name, model: "sdxl-1.0", generationTime: Date.now() - start };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      return { success: false, error: message, provider: this.name, model: "sdxl-1.0", generationTime: Date.now() - start };
    }
  }
}
