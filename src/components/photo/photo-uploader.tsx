"use client";

import { useState, useRef, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, RotateCcw, Check, X, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fileToBase64 } from "@/lib/utils";
import { validateImageFile } from "@/lib/validators/upload";

interface PhotoUploaderProps {
  onPhotoReady: (base64: string) => void;
  locale: "en" | "ar";
}

const t = {
  en: {
    title: "Upload Your Photo",
    subtitle: "Take a photo or upload from your gallery",
    dragHint: "Drag & drop your photo here",
    orText: "or",
    takePhoto: "Take Photo",
    uploadPhoto: "Upload Photo",
    retake: "Retake",
    usePhoto: "Use This Photo",
    error: "Something went wrong",
    formats: "JPG, PNG, WEBP up to 10MB",
    tip: "📸 For best results: close-up photo of your child's face, centered, looking at camera",
  },
  ar: {
    title: "ارفع صورتك",
    subtitle: "التقط صورة أو ارفعها من معرضك",
    dragHint: "اسحب وأفلت صورتك هنا",
    orText: "أو",
    takePhoto: "التقاط صورة",
    uploadPhoto: "رفع صورة",
    retake: "إعادة الالتقاط",
    usePhoto: "استخدام هذه الصورة",
    error: "حدث خطأ ما",
    formats: "JPG، PNG، WEBP حتى 10 ميغابايت",
    tip: "📸 أفضل النتائج: صورة قريبة لوجه طفلك، في المنتصف، ينظر إلى الكاميرا",
  },
};

export function PhotoUploader({ onPhotoReady, locale }: PhotoUploaderProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const text = t[locale];
  const isRtl = locale === "ar";

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) { setError(validationError); return; }

    try {
      const b64 = await fileToBase64(file);
      const dataUrl = `data:${file.type};base64,${b64}`;
      setPreview(dataUrl);
      setBase64(b64);
      setError(null);
    } catch {
      setError(text.error);
    }
  }, [text.error]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      setCameraStream(stream);
      setShowCamera(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setError("Camera access denied");
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const b64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
    setPreview(dataUrl);
    setBase64(b64);
    stopCamera();
    setError(null);
  };

  const stopCamera = () => {
    cameraStream?.getTracks().forEach(t => t.stop());
    setCameraStream(null);
    setShowCamera(false);
  };

  const reset = () => {
    setPreview(null);
    setBase64(null);
    setError(null);
    stopCamera();
  };

  const confirmPhoto = () => {
    if (base64) onPhotoReady(base64);
  };

  return (
    <div className={cn("w-full max-w-lg mx-auto", isRtl && "rtl")}>
      <AnimatePresence mode="wait">
        {/* Camera view */}
        {showCamera && (
          <motion.div
            key="camera"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative rounded-3xl overflow-hidden bg-black shadow-2xl"
          >
            <video ref={videoRef} autoPlay playsInline className="w-full aspect-square object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            <div className="absolute inset-0 border-4 border-white/30 rounded-3xl pointer-events-none" />
            {/* Face guide overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-60 border-4 border-white/60 rounded-[50%]" />
            </div>
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4">
              <Button onClick={stopCamera} variant="ghost" className="bg-white/20 text-white hover:bg-white/30 rounded-full" size="icon">
                <X className="h-5 w-5" />
              </Button>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={capturePhoto}
                className="w-16 h-16 rounded-full bg-white shadow-lg border-4 border-white/50 hover:scale-105 transition-transform"
              >
                <div className="w-full h-full rounded-full bg-white" />
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Photo preview */}
        {preview && !showCamera && (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-4"
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <img src={preview} alt="Preview" className="w-full aspect-square object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-4 right-4 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center"
              >
                <Check className="h-4 w-4 text-white" />
              </motion.div>
            </div>
            <div className="flex gap-3">
              <Button onClick={reset} variant="outline" className="flex-1">
                <RotateCcw className="h-4 w-4" />
                {text.retake}
              </Button>
              <Button onClick={confirmPhoto} variant="magic" className="flex-1">
                <Check className="h-4 w-4" />
                {text.usePhoto}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Upload area */}
        {!preview && !showCamera && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-4"
          >
            {/* Dropzone */}
            <div
              {...getRootProps()}
              className={cn(
                "relative border-2 border-dashed rounded-3xl p-12 text-center cursor-pointer transition-all duration-200",
                isDragActive
                  ? "border-purple-500 bg-purple-50 dark:bg-purple-950/30 scale-[1.02]"
                  : "border-gray-300 dark:border-gray-700 hover:border-purple-400 hover:bg-purple-50/50 dark:hover:bg-purple-950/20"
              )}
            >
              <input {...getInputProps()} />
              <motion.div
                animate={isDragActive ? { scale: [1, 1.1, 1] } : {}}
                transition={{ duration: 0.5 }}
                className="flex flex-col items-center gap-4"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                  <ImageIcon className="h-8 w-8 text-white" />
                </div>
                <div>
                  <p className="font-bold text-lg">{isDragActive ? "Drop it here! 🎯" : text.dragHint}</p>
                  <p className="text-[var(--muted-foreground)] text-sm mt-1">{text.formats}</p>
                </div>
                <Button variant="outline" className="mt-2">
                  <Upload className="h-4 w-4" />
                  {text.uploadPhoto}
                </Button>
              </motion.div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-[var(--border)]" />
              <span className="text-[var(--muted-foreground)] text-sm">{text.orText}</span>
              <div className="flex-1 h-px bg-[var(--border)]" />
            </div>

            {/* Camera button */}
            <Button onClick={startCamera} variant="outline" size="lg" className="w-full">
              <Camera className="h-5 w-5" />
              {text.takePhoto}
            </Button>

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950/30 rounded-xl text-red-600 text-sm"
              >
                <X className="h-4 w-4 flex-shrink-0" />
                {error}
              </motion.div>
            )}

            {/* Tip */}
            <div className="text-center text-sm text-[var(--muted-foreground)]">{text.tip}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
