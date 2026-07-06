"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, RotateCcw, Check, X, ImageIcon, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fileToBase64 } from "@/lib/utils";
import { validateImageFile } from "@/lib/validators/upload";

interface PhotoUploaderProps {
  onPhotoReady: (base64: string) => void;
  locale: "en" | "ar";
  warnings?: string[];
  photoError?: string | null;
  isProcessing?: boolean;
}

const PHOTO_TIPS = {
  en: [
    "Face looking straight at the camera",
    "Good lighting — no shadows on face",
    "Only one child in the photo",
    "No sunglasses or face coverings",
    "High resolution, not blurry",
  ],
  ar: [
    "وجه الطفل مباشر أمام الكاميرا",
    "إضاءة جيدة — بدون ظلال على الوجه",
    "طفل واحد فقط في الصورة",
    "بدون نظارات شمسية أو غطاء للوجه",
    "صورة عالية الدقة وغير ضبابية",
  ],
};

const t = {
  en: {
    dragHint: "Drag & drop your photo here",
    uploadPhoto: "Choose Photo",
    retake: "Change Photo",
    usePhoto: "Use This Photo",
    error: "Something went wrong",
    formats: "JPG, PNG, WEBP up to 10MB",
    tipsTitle: "For best results, use a photo where:",
    warningsTitle: "Photo tips:",
  },
  ar: {
    dragHint: "اسحب وأفلت صورتك هنا",
    uploadPhoto: "اختر صورة",
    retake: "تغيير الصورة",
    usePhoto: "استخدام هذه الصورة",
    error: "حدث خطأ ما",
    formats: "JPG، PNG، WEBP حتى 10 ميغابايت",
    tipsTitle: "للحصول على أفضل النتائج، استخدم صورة:",
    warningsTitle: "تلميحات للصورة:",
  },
};

export function PhotoUploader({ onPhotoReady, locale, warnings = [], photoError, isProcessing = false }: PhotoUploaderProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const text = t[locale];
  const isRtl = locale === "ar";

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) { setError(validationError); return; }

    try {
      const b64 = await fileToBase64(file);
      setPreview(`data:${file.type};base64,${b64}`);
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

  const reset = () => {
    setPreview(null);
    setBase64(null);
    setError(null);
  };

  const confirmPhoto = () => {
    if (base64) onPhotoReady(base64);
  };

  return (
    <div className={cn("w-full max-w-lg mx-auto", isRtl && "rtl")}>
      <AnimatePresence mode="wait">
        {/* Photo preview */}
        {preview && (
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
              {isProcessing ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-4 right-4 w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center"
                >
                  <Loader2 className="h-4 w-4 text-white animate-spin" />
                </motion.div>
              ) : photoError ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-4 right-4 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center"
                >
                  <X className="h-4 w-4 text-white" />
                </motion.div>
              ) : (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-4 right-4 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center"
                >
                  <Check className="h-4 w-4 text-white" />
                </motion.div>
              )}
            </div>

            {photoError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-950/30 rounded-xl text-red-600 text-sm"
              >
                <X className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">{locale === "en" ? "Photo rejected" : "تم رفض الصورة"}</p>
                  <p className="text-xs mt-0.5 opacity-80">{photoError}</p>
                </div>
              </motion.div>
            )}

            <div className={cn("flex gap-3", isProcessing && "opacity-60 pointer-events-none")}>
              <Button onClick={reset} variant="outline" className="flex-1">
                <RotateCcw className="h-4 w-4" />
                {text.retake}
              </Button>
              {!photoError && (
                <Button onClick={confirmPhoto} variant="magic" className="flex-1" disabled={isProcessing}>
                  {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  {isProcessing ? (locale === "en" ? "Checking face…" : "جارٍ التحقق…") : text.usePhoto}
                </Button>
              )}
            </div>
          </motion.div>
        )}

        {/* Upload area */}
        {!preview && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-4"
          >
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
                <Button variant="outline" className="mt-2" type="button">
                  <Upload className="h-4 w-4" />
                  {text.uploadPhoto}
                </Button>
              </motion.div>
            </div>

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

            {warnings.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl text-amber-700 dark:text-amber-400 text-sm space-y-1"
              >
                <div className="flex items-center gap-1 font-medium">
                  <AlertTriangle className="h-4 w-4" />
                  {text.warningsTitle}
                </div>
                {warnings.map((w, i) => <p key={i} className="text-xs ml-5">{w}</p>)}
              </motion.div>
            )}

            <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-xl text-sm space-y-1">
              <p className="font-medium text-blue-700 dark:text-blue-300 text-xs">{text.tipsTitle}</p>
              <ul className="space-y-0.5 ml-1">
                {PHOTO_TIPS[locale].map((tip, i) => (
                  <li key={i} className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400">
                    <span className="text-green-500">✓</span> {tip}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
