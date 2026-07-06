import { GoogleGenAI } from "@google/genai";
import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

// gemini-2.0-flash-preview-image-generation: free tier, 1500 req/day, no credit card.
// Accepts image + text instruction → returns edited image.
const MODEL = "gemini-2.0-flash-preview-image-generation";

export class GeminiProvider implements AIProvider {
  name = "gemini";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return { success: false, error: "GEMINI_API_KEY is not set", provider: this.name, model: MODEL, generationTime: 0 };
    }

    try {
      const ai = new GoogleGenAI({ apiKey });

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: request.referenceImageBase64,
                },
              },
              { text: request.prompt },
            ],
          },
        ],
        config: {
          responseModalities: ["IMAGE"],
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const imagePart = parts.find((p) => p.inlineData?.data);
      if (!imagePart?.inlineData?.data) {
        return { success: false, error: "Gemini returned no image", provider: this.name, model: MODEL, generationTime: Date.now() - start };
      }

      return {
        success: true,
        imageBase64: imagePart.inlineData.data,
        provider: this.name,
        model: MODEL,
        generationTime: Date.now() - start,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gemini generation failed";
      console.error("[Gemini] Error:", message);
      return { success: false, error: message, provider: this.name, model: MODEL, generationTime: Date.now() - start };
    }
  }
}
