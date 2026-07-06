import type { AIProvider, ImageGenerationRequest, ImageGenerationResult } from "../types";

// AI Horde: community GPU cloud — completely free, no signup, no key.
// Anonymous key "0000000000" is built in. Has real image-to-image support.
// Downside: queue time varies 30-180s depending on volunteer GPU availability.

const BASE = "https://aihorde.net/api/v2";
const ANON_KEY = "0000000000";
const POLL_MS = 6_000;
const MAX_WAIT_MS = 240_000; // 4 min — stays inside Vercel's 300s limit

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export class AIHordeProvider implements AIProvider {
  name = "aihorde";

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const start = Date.now();

    try {
      // 1. Submit img2img job
      const submitRes = await fetch(`${BASE}/generate/async`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: ANON_KEY },
        body: JSON.stringify({
          prompt: request.prompt,
          source_image: request.referenceImageBase64,
          source_processing: "img2img",
          denoising_strength: 0.65,
          models: ["Deliberate", "Realistic Vision 5.1", "stable_diffusion"],
          params: {
            width: 512,
            height: 512,
            steps: 25,
            n: 1,
            cfg_scale: 7,
            sampler_name: "k_euler_a",
          },
          r2: true,
          shared: false,
          nsfw: false,
        }),
      });

      if (!submitRes.ok) {
        const err = await submitRes.text().catch(() => submitRes.statusText);
        return { success: false, error: `AI Horde submit failed: ${err}`, provider: this.name, model: "stable_diffusion", generationTime: Date.now() - start };
      }

      const { id } = (await submitRes.json()) as { id: string };
      if (!id) {
        return { success: false, error: "AI Horde returned no job ID", provider: this.name, model: "stable_diffusion", generationTime: Date.now() - start };
      }

      // 2. Poll until done
      const deadline = start + MAX_WAIT_MS;
      while (Date.now() < deadline) {
        await sleep(POLL_MS);

        const checkRes = await fetch(`${BASE}/generate/check/${id}`, {
          headers: { apikey: ANON_KEY },
        });
        if (!checkRes.ok) continue;

        const check = (await checkRes.json()) as { done: boolean; faulted?: boolean; queue_position?: number; wait_time?: number };

        if (check.faulted) {
          return { success: false, error: "AI Horde: generation faulted", provider: this.name, model: "stable_diffusion", generationTime: Date.now() - start };
        }

        if (!check.done) {
          console.log(`[AIHorde] queue #${check.queue_position}, ~${check.wait_time}s remaining`);
          continue;
        }

        // 3. Fetch final result
        const statusRes = await fetch(`${BASE}/generate/status/${id}`, {
          headers: { apikey: ANON_KEY },
        });
        if (!statusRes.ok) {
          return { success: false, error: "AI Horde: failed to fetch result", provider: this.name, model: "stable_diffusion", generationTime: Date.now() - start };
        }

        const status = (await statusRes.json()) as { generations?: Array<{ img: string; model: string }> };
        const gen = status.generations?.[0];
        if (!gen?.img) {
          return { success: false, error: "AI Horde: no image in result", provider: this.name, model: "stable_diffusion", generationTime: Date.now() - start };
        }

        // img is a URL — download and convert to base64
        const imgRes = await fetch(gen.img);
        const imageBase64 = Buffer.from(await imgRes.arrayBuffer()).toString("base64");

        return {
          success: true,
          imageBase64,
          provider: this.name,
          model: gen.model ?? "stable_diffusion",
          generationTime: Date.now() - start,
        };
      }

      return { success: false, error: "AI Horde timed out after 4 minutes — community GPUs may be busy, try again", provider: this.name, model: "stable_diffusion", generationTime: Date.now() - start };
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI Horde request failed";
      return { success: false, error: message, provider: this.name, model: "stable_diffusion", generationTime: Date.now() - start };
    }
  }
}
