"use client";

import { useEffect, useRef } from "react";

type SoundEffect = "success" | "click" | "camera" | "magic";

const SOUNDS: Record<SoundEffect, string> = {
  success: "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAA...", // placeholder
  click: "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAA...",
  camera: "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAA...",
  magic: "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAA...",
};

export function useSoundEffect() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const play = (effect: SoundEffect) => {
    if (typeof window === "undefined") return;
    try {
      const audio = new Audio(SOUNDS[effect]);
      audio.volume = 0.3;
      audio.play().catch(() => {});
    } catch {}
  };

  return { play };
}

export function SoundEffectProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
