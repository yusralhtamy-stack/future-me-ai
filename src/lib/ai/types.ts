export interface AIProvider {
  name: string;
  /** True for text-to-image providers — signals the route to use a descriptive prompt and apply face composite. */
  isTextToImage?: boolean;
  generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult>;
}

export interface ImageGenerationRequest {
  prompt: string;
  negativePrompt?: string;
  referenceImageBase64: string;
  width?: number;
  height?: number;
  quality?: "standard" | "hd";
  style?: "vivid" | "natural";
  /** When true, the provider should run CodeFormer face restoration before generation. */
  shouldEnhanceFace?: boolean;
}

export interface ImageGenerationResult {
  success: boolean;
  imageUrl?: string;
  imageBase64?: string;
  error?: string;
  provider: string;
  model: string;
  generationTime: number;
  /** True when the model extracts and injects face identity internally (skip face composite). */
  preservesIdentity?: boolean;
}
