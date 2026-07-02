"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PhotoBoothProps {
  onCapture: (base64: string) => void;
  locale: "en" | "ar";
}

export function PhotoBooth({ onCapture, locale }: PhotoBoothProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isReady, setIsReady] = useState(false);
  const isRtl = locale === "ar";

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 1280, height: 720 },
      });
      setStream(s);
      setIsReady(true);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch {
      console.error("Camera not available");
    }
  };

  const stopCamera = () => {
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
    setIsReady(false);
  };

  const startCountdown = () => {
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c === null || c <= 1) {
          clearInterval(interval);
          capturePhoto();
          return null;
        }
        return c - 1;
      });
    }, 1000);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
    onCapture(base64);
  };

  return (
    <div className={`relative ${isRtl ? "rtl" : "ltr"}`}>
      {/* Camera view */}
      <div className="relative rounded-3xl overflow-hidden bg-black shadow-2xl">
        <video ref={videoRef} autoPlay playsInline className="w-full aspect-video object-cover" />
        <canvas ref={canvasRef} className="hidden" />

        {/* Face guide */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-56 h-72 border-4 border-white/50 rounded-[50%] shadow-glow" />
        </div>

        {/* Countdown overlay */}
        <AnimatePresence>
          {countdown !== null && (
            <motion.div
              key={countdown}
              initial={{ scale: 2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <div className="text-8xl font-black text-white drop-shadow-2xl"
                style={{ textShadow: "0 0 30px rgba(124, 58, 237, 0.8)" }}>
                {countdown}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Corner guides */}
        {[
          "top-4 left-4 border-t-4 border-l-4",
          "top-4 right-4 border-t-4 border-r-4",
          "bottom-4 left-4 border-b-4 border-l-4",
          "bottom-4 right-4 border-b-4 border-r-4",
        ].map((cls, i) => (
          <div key={i} className={`absolute w-8 h-8 border-white/60 ${cls}`} />
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 mt-4">
        <Button onClick={startCountdown} variant="magic" size="xl" disabled={!isReady || countdown !== null} className="rounded-full px-8">
          <Timer className="h-6 w-6" />
          {locale === "en" ? "3... 2... 1... Smile! 😊" : "3... 2... 1... ابتسم! 😊"}
        </Button>
        <Button onClick={capturePhoto} variant="white" size="icon" className="w-14 h-14 rounded-full shadow-lg" disabled={!isReady}>
          <Camera className="h-6 w-6 text-purple-600" />
        </Button>
      </div>

      <p className="text-center text-sm text-[var(--muted-foreground)] mt-3">
        {locale === "en" ? "💡 Look at the camera and smile your biggest smile!" : "💡 انظر إلى الكاميرا وابتسم أجمل ابتسامة!"}
      </p>
    </div>
  );
}
