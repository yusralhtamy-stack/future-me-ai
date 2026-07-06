"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { PhotoUploader } from "@/components/photo/photo-uploader";
import { CareerGrid } from "@/components/career/career-grid";
import { LoadingScreen } from "@/components/result/loading-screen";
import { ResultViewer } from "@/components/result/result-viewer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/hooks/use-locale";
import { useCareers } from "@/hooks/use-careers";
import { useGeneration } from "@/hooks/use-generation";
import { CareerCardSkeleton } from "@/components/shared/loading-skeleton";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import type { Career } from "@/types";

type Step = "photo" | "career" | "loading" | "result";

const stepLabels = {
  en: ["Upload Photo", "Choose Career", "Creating Magic", "Your Future"],
  ar: ["رفع الصورة", "اختر المهنة", "صنع السحر", "مستقبلك"],
};

export default function GeneratePage() {
  const { locale, isRtl } = useLocale();
  const { data: careers, isLoading: careersLoading } = useCareers();
  const { state, progress, result, error, generate, reset } = useGeneration();
  const [step, setStep] = useState<Step>("photo");
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selectedCareer, setSelectedCareer] = useState<Career | null>(null);
  const [childName, setChildName] = useState("");
  const [preprocessed, setPreprocessed] = useState<{ preprocessedBase64?: string; shouldEnhanceFace?: boolean } | null>(null);
  const [photoWarnings, setPhotoWarnings] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preprocessingPhoto, setPreprocessingPhoto] = useState(false);
  const labels = stepLabels[locale];
  const router = useRouter();

  const stepIndex = ["photo", "career", "loading", "result"].indexOf(step);

  const handlePhotoReady = async (base64: string) => {
    setPhotoBase64(base64);
    setPhotoPreview(`data:image/jpeg;base64,${base64}`);
    setPhotoError(null);
    setPhotoWarnings([]);
    setPreprocessed(null);
    setPreprocessingPhoto(true);
    try {
      const res = await fetch("/api/preprocess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64 }),
      });
      if (res.ok) {
        const data = await res.json() as {
          success: boolean;
          processedBase64?: string;
          rejectionReason?: string;
          warnings?: string[];
          quality?: { shouldEnhanceFace?: boolean };
        };
        if (data.success && data.processedBase64) {
          setPreprocessed({ preprocessedBase64: data.processedBase64, shouldEnhanceFace: data.quality?.shouldEnhanceFace });
          setPhotoWarnings(data.warnings ?? []);
          setStep("career");
        } else if (!data.success && data.rejectionReason) {
          setPhotoError(data.rejectionReason);
          return;
        } else {
          setStep("career");
        }
      } else {
        setStep("career");
      }
    } catch {
      setStep("career");
    } finally {
      setPreprocessingPhoto(false);
    }
  };

  const handleCareerSelect = async (career: Career) => {
    setSelectedCareer(career);
    setStep("loading");
    try {
      await generate(photoBase64!, career.id, locale, childName || undefined, preprocessed ?? undefined);
      setStep("result");
    } catch {
      setStep("career");
    }
  };

  const handleGenerateAgain = () => {
    reset();
    setStep("photo");
    setPhotoBase64(null);
    setPhotoPreview(null);
    setSelectedCareer(null);
    setChildName("");
    setPreprocessed(null);
    setPhotoWarnings([]);
    setPhotoError(null);
    setPreprocessingPhoto(false);
  };

  if (step === "loading" && selectedCareer) {
    return <LoadingScreen career={selectedCareer} locale={locale} progress={progress} />;
  }

  if (step === "result") {
    if (!result) {
      // Generation failed — go back to career selection to show error
      setTimeout(() => setStep("career"), 0);
      return null;
    }
    return (
      <ResultViewer
        image={result}
        originalImageUrl={photoPreview ?? undefined}
        locale={locale}
        onGenerateAgain={handleGenerateAgain}
      />
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-violet-50 via-purple-50 to-pink-50 dark:from-violet-950 dark:via-purple-950 dark:to-pink-950 ${isRtl ? "rtl" : "ltr"}`}>
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-white/20">
        <div className="container mx-auto px-4 h-16 flex items-center gap-4">
          <button onClick={() => router.push("/")} className="p-2 rounded-xl hover:bg-[var(--muted)] transition-colors">
            {isRtl ? <ArrowRight className="h-5 w-5" /> : <ArrowLeft className="h-5 w-5" />}
          </button>
          <div className="flex-1">
            {/* Progress steps */}
            <div className="flex items-center gap-2 justify-center">
              {labels.slice(0, 2).map((label, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 ${stepIndex >= i ? "opacity-100" : "opacity-40"}`}>
                    <div className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center transition-all ${stepIndex >= i ? "bg-gradient-to-r from-violet-500 to-pink-500 text-white" : "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                      {i + 1}
                    </div>
                    <span className="text-sm font-medium hidden sm:block">{label}</span>
                  </div>
                  {i < 1 && <div className="w-8 h-px bg-[var(--border)]" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <AnimatePresence mode="wait">
          {/* Photo step */}
          {step === "photo" && (
            <motion.div
              key="photo"
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className="space-y-8"
            >
              <div className="text-center">
                <span className="text-5xl block mb-4">📸</span>
                <h1 className="text-3xl md:text-4xl font-black mb-3">
                  {locale === "en" ? "Upload Your Photo" : "ارفع صورتك"}
                </h1>
                <p className="text-[var(--muted-foreground)] text-lg">
                  {locale === "en" ? "Use a clear, front-facing photo for best results" : "استخدم صورة واضحة بالوجه للأمام للحصول على أفضل النتائج"}
                </p>
              </div>

              {/* Child name (optional) */}
              <div className="max-w-sm mx-auto">
                <label className="block text-sm font-semibold mb-2 text-[var(--muted-foreground)]">
                  {locale === "en" ? "Child's name (optional)" : "اسم الطفل (اختياري)"}
                </label>
                <Input
                  placeholder={locale === "en" ? "e.g. Sara, Ahmed..." : "مثل: سارة، أحمد..."}
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  maxLength={50}
                />
              </div>

              <PhotoUploader
                onPhotoReady={handlePhotoReady}
                locale={locale}
                warnings={photoWarnings}
                photoError={photoError}
                isProcessing={preprocessingPhoto}
              />
            </motion.div>
          )}

          {/* Career selection step */}
          {step === "career" && (
            <motion.div
              key="career"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-4">
                {/* Photo thumbnail */}
                {photoPreview && (
                  <div className="relative flex-shrink-0">
                    <img
                      src={photoPreview}
                      alt="Your photo"
                      className="w-14 h-14 rounded-2xl object-cover shadow-md border-2 border-purple-200"
                    />
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-[10px] font-bold">✓</span>
                    </div>
                  </div>
                )}
                <div>
                  <h1 className="text-2xl md:text-3xl font-black">
                    {locale === "en" ? "Choose a Career" : "اختر مهنة"}
                    {childName && <span className="text-[var(--muted-foreground)] font-normal text-lg"> {locale === "en" ? "for" : "لـ"} {childName}</span>}
                  </h1>
                  <p className="text-[var(--muted-foreground)]">
                    {locale === "en" ? "Pick any career to see the transformation!" : "اختر أي مهنة لرؤية التحول!"}
                  </p>
                </div>
              </div>

              {/* Error display */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-950/30 rounded-2xl text-red-600 border border-red-200"
                >
                  <X className="h-5 w-5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold">{locale === "en" ? "Generation failed" : "فشل التوليد"}</p>
                    <p className="text-sm opacity-80">{error}</p>
                  </div>
                </motion.div>
              )}

              {careersLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {Array.from({ length: 15 }).map((_, i) => <CareerCardSkeleton key={i} />)}
                </div>
              ) : (
                <CareerGrid
                  careers={careers ?? []}
                  onSelect={handleCareerSelect}
                  locale={locale}
                />
              )}

              <div className="flex justify-start pt-4">
                <Button variant="outline" onClick={() => setStep("photo")}>
                  {isRtl ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
                  {locale === "en" ? "Change Photo" : "تغيير الصورة"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
