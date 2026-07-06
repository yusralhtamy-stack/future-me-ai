import type { AIProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { StabilityProvider } from "./stability";
import { HuggingFaceProvider } from "./huggingface";
import { GeminiProvider } from "./gemini";
import { AIHordeProvider } from "./aihorde";
import { PollinationsProvider } from "./pollinations";

export function getAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER;

  if (provider === "openai" && process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (provider === "stability" && process.env.STABILITY_API_KEY) return new StabilityProvider();
  if (provider === "huggingface" && process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();
  if (provider === "gemini" && process.env.GEMINI_API_KEY) return new GeminiProvider();
  if (provider === "aihorde") return new AIHordeProvider();
  if (provider === "pollinations") return new PollinationsProvider();

  // Auto-detect paid providers first; fall back to Pollinations (free, T2I + face composite)
  if (process.env.GEMINI_API_KEY) return new GeminiProvider();
  if (process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (process.env.STABILITY_API_KEY) return new StabilityProvider();

  // Pollinations: always free, no key, fast flux-realism T2I — face composite applied in route
  return new PollinationsProvider();
}

export { OpenAIProvider } from "./openai";
export { StabilityProvider } from "./stability";
export { HuggingFaceProvider } from "./huggingface";
export { GeminiProvider } from "./gemini";
export { AIHordeProvider } from "./aihorde";
export { PollinationsProvider } from "./pollinations";
