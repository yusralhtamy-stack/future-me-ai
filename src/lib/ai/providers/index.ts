import type { AIProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { StabilityProvider } from "./stability";
import { HuggingFaceProvider } from "./huggingface";
import { GeminiProvider } from "./gemini";
import { AIHordeProvider } from "./aihorde";

export function getAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER;

  if (provider === "openai" && process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (provider === "stability" && process.env.STABILITY_API_KEY) return new StabilityProvider();
  if (provider === "huggingface" && process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();
  if (provider === "gemini" && process.env.GEMINI_API_KEY) return new GeminiProvider();
  if (provider === "aihorde") return new AIHordeProvider();

  // Auto-detect: try paid providers first (better quality), then free fallback
  if (process.env.GEMINI_API_KEY) return new GeminiProvider();
  if (process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (process.env.STABILITY_API_KEY) return new StabilityProvider();
  if (process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();

  // AI Horde: always available, no key needed, real image-to-image (community GPUs)
  return new AIHordeProvider();
}

export { OpenAIProvider } from "./openai";
export { StabilityProvider } from "./stability";
export { HuggingFaceProvider } from "./huggingface";
export { GeminiProvider } from "./gemini";
export { AIHordeProvider } from "./aihorde";
