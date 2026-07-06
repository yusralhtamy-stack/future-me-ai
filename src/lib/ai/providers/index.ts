import type { AIProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { StabilityProvider } from "./stability";
import { PollinationsProvider } from "./pollinations";
import { FalAIProvider } from "./falai";

const hasFalKey = () => !!(process.env.FAL_KEY || process.env.FAL_API_KEY);

export function getAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER;

  // Explicit provider override
  if (provider === "falai" && hasFalKey()) return new FalAIProvider();
  if (provider === "stability" && process.env.STABILITY_API_KEY) return new StabilityProvider();
  if (provider === "openai" && process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (provider === "pollinations") return new PollinationsProvider();

  // Auto-detect: identity-preserving image-to-image models only.
  // Pollinations is text-only and cannot preserve child identity — excluded.
  if (hasFalKey()) return new FalAIProvider();
  if (process.env.OPENAI_API_KEY) return new OpenAIProvider();
  if (process.env.STABILITY_API_KEY) return new StabilityProvider();

  // No valid API key found — fal.ai (FAL_KEY) is required for generation.
  throw new Error("No AI provider configured. Set FAL_KEY in your environment variables.");
}

export { OpenAIProvider } from "./openai";
export { StabilityProvider } from "./stability";
export { PollinationsProvider } from "./pollinations";
export { FalAIProvider } from "./falai";
