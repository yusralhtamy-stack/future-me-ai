import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

// PhotoMaker v2 — identity-preserving portrait generation
// Takes reference face images + style prompt, preserves identity
const PHOTOMAKER_MODEL = "tencentarc/photomaker-style:467d062309da518648ba89d226490e02b8ed09b5abf at /versions/1";
const PHOTOMAKER_V2    = "tencentarc/photomaker:ddfc2135c1cd62c3ae67b7ae5a835ff9c36c09f5";
const API_BASE         = "https://api.replicate.com/v1";

interface ReplicatePrediction {
  id: string;
  status: "starting" | "processing" | "succeeded" | "failed" | "canceled";
  output?: string | string[];
  error?: string;
  urls?: { get: string };
}

async function poll(predictionUrl: string, apiKey: string, maxMs = 120_000): Promise<ReplicatePrediction> {
  const deadline = Date.now() + maxMs;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2500));
    const res = await fetch(predictionUrl, {
      headers: { Authorization: `Token ${apiKey}` },
      signal: AbortSignal.timeout(15_000),
    });
    const data = await res.json() as ReplicatePrediction;
    if (data.status === "succeeded" || data.status === "failed" || data.status === "canceled") {
      return data;
    }
  }
  throw new Error("Replicate prediction timed out");
}

export class ReplicateProvider implements AIProvider {
  name = "replicate";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();
    const apiKey = process.env.REPLICATE_API_TOKEN;

    if (!apiKey) {
      return { success: false, error: "REPLICATE_API_TOKEN is not set", provider: this.name, model: PHOTOMAKER_V2, generationTime: 0 };
    }

    const imageDataUrl = `data:image/jpeg;base64,${request.referenceImageBase64}`;

    try {
      const createRes = await fetch(`${API_BASE}/predictions`, {
        method: "POST",
        headers: {
          Authorization: `Token ${apiKey}`,
          "Content-Type": "application/json",
          Prefer: "respond-async",
        },
        body: JSON.stringify({
          version: PHOTOMAKER_V2.split(":")[1],
          input: {
            prompt: `img, ${request.prompt}`,
            input_image: imageDataUrl,
            style_name: "Photographic (Default)",
            num_outputs: 1,
            num_steps: 50,
            style_strength_ratio: 20,
            guidance_scale: 5,
          },
        }),
        signal: AbortSignal.timeout(30_000),
      });

      if (!createRes.ok) {
        const errText = await createRes.text().catch(() => createRes.statusText);
        return { success: false, error: `Replicate ${createRes.status}: ${errText}`, provider: this.name, model: PHOTOMAKER_V2, generationTime: Date.now() - start };
      }

      const prediction = await createRes.json() as ReplicatePrediction;
      if (!prediction.id) {
        return { success: false, error: "Replicate returned no prediction ID", provider: this.name, model: PHOTOMAKER_V2, generationTime: Date.now() - start };
      }

      const pollUrl = `${API_BASE}/predictions/${prediction.id}`;
      const result = await poll(pollUrl, apiKey);

      if (result.status !== "succeeded" || !result.output) {
        return { success: false, error: result.error ?? "Replicate prediction failed", provider: this.name, model: PHOTOMAKER_V2, generationTime: Date.now() - start };
      }

      const outputUrl = Array.isArray(result.output) ? result.output[0] : result.output;
      const imgRes = await fetch(outputUrl, { signal: AbortSignal.timeout(60_000) });
      const imageBase64 = Buffer.from(await imgRes.arrayBuffer()).toString("base64");

      return {
        success: true,
        imageBase64,
        provider: this.name,
        model: PHOTOMAKER_V2,
        generationTime: Date.now() - start,
        preservesIdentity: true,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Replicate request failed";
      console.error("[Replicate] error:", message);
      return { success: false, error: message, provider: this.name, model: PHOTOMAKER_V2, generationTime: Date.now() - start };
    }
  }
}
