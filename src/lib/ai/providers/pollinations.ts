import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

const BASE_URL = "https://image.pollinations.ai/prompt";

export class PollinationsProvider implements AIProvider {
  name = "pollinations";
  isTextToImage = true;

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();

    try {
      // Pollinations works as a simple GET — no API key needed
      const seed = Math.floor(Math.random() * 999999);
      const encodedPrompt = encodeURIComponent(request.prompt);
      const url = `${BASE_URL}/${encodedPrompt}?width=768&height=1024&model=flux-realism&nologo=true&seed=${seed}`;

      const res = await fetch(url, {
        headers: { Accept: "image/*" },
        // Pollinations can take ~15-30s
        signal: AbortSignal.timeout(90_000),
      });

      if (!res.ok) {
        throw new Error(`Pollinations API error: ${res.status} ${res.statusText}`);
      }

      const buffer = await res.arrayBuffer();
      const base64 = Buffer.from(buffer).toString("base64");

      return {
        success: true,
        imageBase64: base64,
        provider: "pollinations",
        model: "flux-realism",
        generationTime: Date.now() - start,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Pollinations generation failed";
      return { success: false, error: message, provider: "pollinations", model: "flux-realism", generationTime: Date.now() - start };
    }
  }
}
