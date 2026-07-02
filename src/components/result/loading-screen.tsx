"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import { LOADING_MESSAGES, CAREER_LOADING_MESSAGES } from "@/config/app";
import type { Career } from "@/types";

interface LoadingScreenProps {
  career: Career;
  locale: "en" | "ar";
  progress?: number;
}

const particles = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  delay: Math.random() * 3,
  duration: 2 + Math.random() * 3,
  emoji: ["⭐", "✨", "🌟", "💫", "🎉", "🌈"][i % 6],
}));

export function LoadingScreen({ career, locale, progress = 0 }: LoadingScreenProps) {
  const [messageIndex, setMessageIndex] = useState(0);
  const [dots, setDots] = useState("");
  const isRtl = locale === "ar";

  const messages = LOADING_MESSAGES[locale];
  const careerMessage = CAREER_LOADING_MESSAGES[career.slug]?.[locale];

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((i) => (i + 1) % messages.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [messages.length]);

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "" : d + "."));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-violet-900 via-purple-900 to-indigo-900 relative overflow-hidden ${isRtl ? "rtl" : "ltr"}`}>
      {/* Animated particles */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute text-2xl select-none pointer-events-none"
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
          animate={{
            y: [0, -30, 0],
            opacity: [0.3, 1, 0.3],
            scale: [1, 1.3, 1],
            rotate: [0, 360],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
          }}
        >
          {p.emoji}
        </motion.div>
      ))}

      {/* Glow blobs */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute w-96 h-96 bg-purple-500 rounded-full blur-3xl opacity-30"
      />
      <motion.div
        animate={{ scale: [1.2, 1, 1.2], opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 4, repeat: Infinity, delay: 1 }}
        className="absolute w-80 h-80 bg-pink-500 rounded-full blur-3xl opacity-20"
      />

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-6 text-center max-w-md w-full">
        {/* Career icon - pulsing */}
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            boxShadow: [
              "0 0 30px rgba(168, 85, 247, 0.4)",
              "0 0 60px rgba(168, 85, 247, 0.8)",
              "0 0 30px rgba(168, 85, 247, 0.4)",
            ],
          }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-28 h-28 rounded-3xl flex items-center justify-center text-6xl shadow-2xl"
          style={{ background: `linear-gradient(135deg, ${career.color}80, ${career.color})` }}
        >
          {career.icon}
        </motion.div>

        {/* Career name */}
        <div>
          <h1 className="text-white text-2xl font-black mb-1">
            {locale === "ar" ? "يتحوّل إلى" : "Becoming a"}
          </h1>
          <h2 className="text-4xl font-black" style={{ color: career.color }}>
            {locale === "ar" ? career.nameAr : career.nameEn}
          </h2>
        </div>

        {/* Animated message */}
        <div className="h-8 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={messageIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="text-purple-200 text-lg font-semibold"
            >
              {careerMessage ?? messages[messageIndex]}{dots}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Progress bar */}
        <div className="w-full space-y-2">
          <Progress value={progress} className="h-3 bg-white/20" />
          <p className="text-purple-300 text-sm">{Math.round(progress)}%</p>
        </div>

        {/* Fun hints */}
        <div className="grid grid-cols-3 gap-3 w-full mt-4">
          {[
            { icon: "🎨", label: locale === "en" ? "Styling..." : "التصميم..." },
            { icon: "🏗️", label: locale === "en" ? "Building scene..." : "بناء المشهد..." },
            { icon: "✨", label: locale === "en" ? "Adding magic..." : "إضافة السحر..." },
          ].map((hint, i) => (
            <motion.div
              key={i}
              animate={{ opacity: progress > (i + 1) * 30 ? 1 : 0.4 }}
              className="text-center p-3 rounded-2xl bg-white/10"
            >
              <div className="text-2xl">{hint.icon}</div>
              <div className="text-xs text-purple-200 mt-1">{hint.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
