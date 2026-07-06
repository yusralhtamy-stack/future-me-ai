import type { AIProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { StabilityProvider } from "./stability";
import { HuggingFaceProvider } from "./huggingface";
import { GeminiProvider } from "./gemini";
import { AIHordeProvider } from "./aihorde";
import { PollinationsProvider } from "./pollinations";
import { FalAIProvider } from "./falai";

export function getAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER;

  // Explicit override via AI_PROVIDER env var
  if (provider === "falai") return new FalAIProvider();
  if (provider === "openai" && process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (provider === "stability" && process.env.STABILITY_API_KEY) return new StabilityProvider();
  if (provider === "huggingface" && process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();
  if (provider === "gemini" && process.env.GEMINI_API_KEY) return new GeminiProvider();
  if (provider === "aihorde") return new AIHordeProvider();
  if (provider === "pollinations") return new PollinationsProvider();

  // Auto-detect: fal.ai first (FLUX Kontext — best identity preservation)
  if (process.env.FAL_KEY ?? process.env.FAL_API_KEY) return new FalAIProvider();
  if (process.env.GEMINI_API_KEY) return new GeminiProvider();
  if (process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (process.env.STABILITY_API_KEY) return new StabilityProvider();
  // FLUX.1-schnell via HuggingFace — free T2I, much better quality than Pollinations
  if (process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();

  // Free fallback: Pollinations T2I + face composite (no key required)
  return new PollinationsProvider();
}

export { OpenAIProvider } from "./openai";
export { StabilityProvider } from "./stability";
export { HuggingFaceProvider } from "./huggingface";
export { GeminiProvider } from "./gemini";
export { AIHordeProvider } from "./aihorde";
export { PollinationsProvider } from "./pollinations";
export { FalAIProvider } from "./falai";
