import type { AIProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { StabilityProvider } from "./stability";
import { HuggingFaceProvider } from "./huggingface";
import { GeminiProvider } from "./gemini";

export function getAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER;

  if (provider === "openai" && process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (provider === "stability" && process.env.STABILITY_API_KEY) return new StabilityProvider();
  if (provider === "huggingface" && process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();
  if (provider === "gemini" && process.env.GEMINI_API_KEY) return new GeminiProvider();

  // Auto-detect: Gemini first (free, 1500 req/day), then others
  if (process.env.GEMINI_API_KEY) return new GeminiProvider();
  if (process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (process.env.STABILITY_API_KEY) return new StabilityProvider();
  if (process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();

  throw new Error("No AI provider configured. Set GEMINI_API_KEY in your environment variables.");
}

export { OpenAIProvider } from "./openai";
export { StabilityProvider } from "./stability";
export { HuggingFaceProvider } from "./huggingface";
export { GeminiProvider } from "./gemini";
