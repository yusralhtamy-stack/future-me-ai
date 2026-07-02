export interface AIProvider {
  name: string;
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
