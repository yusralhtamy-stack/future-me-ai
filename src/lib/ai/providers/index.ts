import type { AIProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { StabilityProvider } from "./stability";
import { HuggingFaceProvider } from "./huggingface";
import { GeminiProvider } from "./gemini";
import { AIHordeProvider } from "./aihorde";
import { PollinationsProvider } from "./pollinations";
import { FalAIProvider } from "./falai";
import { ReplicateProvider } from "./replicate";

export function getAIProvider(): AIProvider {
  const override = process.env.AI_PROVIDER;

  // Explicit override
  if (override === "falai")       return new FalAIProvider();
  if (override === "replicate")   return new ReplicateProvider();
  if (override === "openai"    && process.env.OPENAI_API_KEY)       return new OpenAIProvider();
  if (override === "stability" && process.env.STABILITY_API_KEY)    return new StabilityProvider();
  if (override === "huggingface"&& process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();
  if (override === "gemini"    && process.env.GEMINI_API_KEY)       return new GeminiProvider();
  if (override === "aihorde")     return new AIHordeProvider();
  if (override === "pollinations") return new PollinationsProvider();

  // Auto-detect priority:
  // 1. fal.ai  — FLUX Kontext (true I2I identity preservation + Real-ESRGAN upscale)
  // 2. Replicate — PhotoMaker v2 (identity-preserving face-driven generation)
  // 3. OpenAI   — DALL-E 3 img2img
  // 4. Stability — SDXL img2img
  // 5. Gemini   — Imagen
  // 6. HuggingFace — FLUX.1-schnell T2I + face composite (free, good quality)
  // 7. Pollinations — last-resort free T2I + face composite
  if (process.env.FAL_KEY          ?? process.env.FAL_API_KEY)   return new FalAIProvider();
  if (process.env.REPLICATE_API_TOKEN)                           return new ReplicateProvider();
  if (process.env.OPENAI_API_KEY)                                return new OpenAIProvider();
  if (process.env.STABILITY_API_KEY)                             return new StabilityProvider();
  if (process.env.GEMINI_API_KEY)                                return new GeminiProvider();
  if (process.env.HUGGINGFACE_API_KEY)                           return new HuggingFaceProvider();
  return new PollinationsProvider();
}

export { OpenAIProvider }    from "./openai";
export { StabilityProvider } from "./stability";
export { HuggingFaceProvider } from "./huggingface";
export { GeminiProvider }    from "./gemini";
export { AIHordeProvider }   from "./aihorde";
export { PollinationsProvider } from "./pollinations";
export { FalAIProvider }     from "./falai";
export { ReplicateProvider } from "./replicate";
