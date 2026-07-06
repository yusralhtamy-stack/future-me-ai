"use client";

import { useState, useCallback } from "react";
import type { GeneratedImage } from "@/types";

type GenerationState = "idle" | "preprocessing" | "generating" | "completed" | "error";

interface PreprocessResult {
  preprocessedBase64?: string;
  shouldEnhanceFace?: boolean;
  warnings?: string[];
}

interface UseGenerationReturn {
  state: GenerationState;
  progress: number;
  result: GeneratedImage | null;
  error: string | null;
  generate: (
    imageBase64: string,
    careerId: string,
    locale: "en" | "ar",
    childName?: string,
    precomputed?: PreprocessResult
  ) => Promise<void>;
  reset: () => void;
}

export function useGeneration(): UseGenerationReturn {
  const [state, setState] = useState<GenerationState>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<GeneratedImage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (
    imageBase64: string,
    careerId: string,
    locale: "en" | "ar",
    childName?: string,
    precomputed?: PreprocessResult
  ) => {
    setState("preprocessing");
    setProgress(5);
    setError(null);
    setResult(null);

    try {
      const sessionId = localStorage.getItem("session_id") ?? `session_${Date.now()}`;
      localStorage.setItem("session_id", sessionId);

      // ── Step 1: Face detection, crop, enhancement ─────────────────────────
      // Skip if caller already pre-processed the image (e.g. at upload time).
      let preprocessedBase64 = precomputed?.preprocessedBase64;
      let shouldEnhanceFace = precomputed?.shouldEnhanceFace;

      if (!preprocessedBase64) {
        try {
          const preprocessRes = await fetch("/api/preprocess", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageBase64 }),
          });

          if (preprocessRes.ok) {
            const preprocessData = await preprocessRes.json() as {
              success: boolean;
              processedBase64?: string;
              rejectionReason?: string;
              quality?: { shouldEnhanceFace?: boolean };
            };

            if (preprocessData.success && preprocessData.processedBase64) {
              preprocessedBase64 = preprocessData.processedBase64;
              shouldEnhanceFace = preprocessData.quality?.shouldEnhanceFace;
            } else if (!preprocessData.success && preprocessData.rejectionReason) {
              throw new Error(preprocessData.rejectionReason);
            }
          }
        } catch (e) {
          if (e instanceof Error && e.message.startsWith("Photo") || e instanceof Error && e.message.startsWith("Image") || e instanceof Error && e.message.startsWith("No face") || e instanceof Error && e.message.startsWith("Multiple")) throw e;
          // Ignore transient network errors — continue with original image
        }
      }

      setProgress(20);
      setState("generating");

      // ── Step 2: Identity-preserving generation ────────────────────────────
      const progressInterval = setInterval(() => {
        setProgress((p) => Math.min(p + 1.2, 85));
      }, 1000);

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          preprocessedBase64,
          careerId,
          locale,
          sessionId,
          childName,
          shouldEnhanceFace,
        }),
      });

      clearInterval(progressInterval);

      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? "Generation failed");
      }

      setProgress(95);
      const data = await res.json() as { image: GeneratedImage };
      setResult(data.image);
      setProgress(100);
      setState("completed");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setError(message);
      setState("error");
      throw err;
    }
  }, []);

  const reset = useCallback(() => {
    setState("idle");
    setProgress(0);
    setResult(null);
    setError(null);
  }, []);

  return { state, progress, result, error, generate, reset };
}
