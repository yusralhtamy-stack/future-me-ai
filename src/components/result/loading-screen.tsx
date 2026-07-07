"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Career } from "@/types";

interface LoadingScreenProps {
  career: Career;
  locale: "en" | "ar";
  progress?: number;
}

const STEPS_EN = [
  { pct: 0,  icon: "🔍", label: "Analysing your photo" },
  { pct: 18, icon: "🧠", label: "Understanding facial features" },
  { pct: 35, icon: "🎨", label: "Generating career scene" },
  { pct: 58, icon: "✂️", label: "Extracting identity" },
  { pct: 72, icon: "🪄", label: "Blending your face in" },
  { pct: 88, icon: "✨", label: "Enhancing final image" },
  { pct: 97, icon: "🎉", label: "Almost done!" },
];

const STEPS_AR = [
  { pct: 0,  icon: "🔍", label: "تحليل صورتك" },
  { pct: 18, icon: "🧠", label: "فهم ملامح الوجه" },
  { pct: 35, icon: "🎨", label: "توليد مشهد المهنة" },
  { pct: 58, icon: "✂️", label: "استخراج هوية الوجه" },
  { pct: 72, icon: "🪄", label: "دمج وجهك في الصورة" },
  { pct: 88, icon: "✨", label: "تحسين الصورة النهائية" },
  { pct: 97, icon: "🎉", label: "اقتربنا من الانتهاء!" },
];

export function LoadingScreen({ career, locale, progress = 0 }: LoadingScreenProps) {
  const isRtl = locale === "ar";
  const steps = isRtl ? STEPS_AR : STEPS_EN;

  // Current step based on progress
  const currentStep = steps.reduce((acc, s) => (progress >= s.pct ? s : acc), steps[0]);

  // Simulated sub-progress message cycling
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 100);
    return () => clearInterval(t);
  }, []);
  const dots = ".".repeat((tick % 4));

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center relative overflow-hidden ${isRtl ? "rtl" : "ltr"}`}
         style={{ background: "linear-gradient(135deg, #1a0533 0%, #2d0a5e 40%, #1a1a4e 100%)" }}>

      {/* Floating particles */}
      {Array.from({ length: 18 }, (_, i) => (
        <motion.div
          key={i}
          className="absolute text-xl select-none pointer-events-none"
          style={{ left: `${(i * 17 + 5) % 95}%`, top: `${(i * 23 + 10) % 90}%` }}
          animate={{ y: [0, -25, 0], opacity: [0.2, 0.8, 0.2], rotate: [0, 360] }}
          transition={{ duration: 2.5 + (i % 3), repeat: Infinity, delay: (i * 0.4) % 3 }}
        >
          {["⭐","✨","🌟","💫","🎉"][i % 5]}
        </motion.div>
      ))}

      {/* Background glow */}
      <motion.div animate={{ scale: [1, 1.3, 1], opacity: [0.15, 0.35, 0.15] }}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute w-[500px] h-[500px] rounded-full blur-3xl"
        style={{ background: career.color + "60" }} />

      {/* Main card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 flex flex-col items-center gap-6 px-8 py-10 max-w-sm w-full mx-4"
      >
        {/* Career icon */}
        <motion.div
          animate={{ scale: [1, 1.08, 1], boxShadow: [`0 0 30px ${career.color}60`, `0 0 70px ${career.color}99`, `0 0 30px ${career.color}60`] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-32 h-32 rounded-3xl flex items-center justify-center text-6xl shadow-2xl"
          style={{ background: `linear-gradient(135deg, ${career.color}88, ${career.color})` }}
        >
          {career.icon}
        </motion.div>

        {/* Title */}
        <div className="text-center">
          <p className="text-purple-300 text-base font-semibold mb-1">
            {isRtl ? "يتحوّل إلى" : "Transforming into"}
          </p>
          <h1 className="text-4xl font-black text-white">{isRtl ? career.nameAr : career.nameEn}</h1>
        </div>

        {/* Step indicator */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="flex items-center gap-3 bg-white/10 rounded-2xl px-5 py-3"
          >
            <span className="text-2xl">{currentStep.icon}</span>
            <span className="text-white font-semibold text-sm">{currentStep.label}{dots}</span>
          </motion.div>
        </AnimatePresence>

        {/* Progress bar */}
        <div className="w-full space-y-2">
          <div className="w-full h-3 bg-white/15 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg, ${career.color}, #a855f7)` }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          </div>
          <div className="flex justify-between text-purple-300 text-xs px-1">
            <span>{Math.round(progress)}%</span>
            <span>{isRtl ? "يُرجى الانتظار…" : "Please wait…"}</span>
          </div>
        </div>

        {/* Step pipeline */}
        <div className="w-full flex justify-between gap-1">
          {steps.map((s, i) => (
            <motion.div
              key={i}
              title={s.label}
              animate={{ opacity: progress >= s.pct ? 1 : 0.25, scale: progress >= s.pct ? 1.1 : 1 }}
              transition={{ duration: 0.3 }}
              className="flex-1 h-1.5 rounded-full"
              style={{ background: progress >= s.pct ? career.color : "rgba(255,255,255,0.2)" }}
            />
          ))}
        </div>

        <p className="text-purple-400 text-xs text-center">
          {isRtl ? "قد يستغرق هذا 15-60 ثانية" : "This may take 15–60 seconds"}
        </p>
      </motion.div>
    </div>
  );
}
