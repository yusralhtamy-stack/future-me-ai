import type { AIProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { StabilityProvider } from "./stability";
import { HuggingFaceProvider } from "./huggingface";

export function getAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER;

  if (provider === "openai" && process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (provider === "stability" && process.env.STABILITY_API_KEY) return new StabilityProvider();
  if (provider === "huggingface" && process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();

  // Auto-detect: HuggingFace first (free), then paid providers as fallback
  if (process.env.HUGGINGFACE_API_KEY) return new HuggingFaceProvider();
  if (process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (process.env.STABILITY_API_KEY) return new StabilityProvider();

  throw new Error("No AI provider configured. Set HUGGINGFACE_API_KEY in your environment variables.");
}

export { OpenAIProvider } from "./openai";
export { StabilityProvider } from "./stability";
export { HuggingFaceProvider } from "./huggingface";
