"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, Star } from "lucide-react";

interface HeroProps {
  locale: "en" | "ar";
}

const content = {
  en: {
    badge: "✨ Magic AI Photo Transformation",
    title: "What Will You",
    titleHighlight: "Become?",
    subtitle: "Upload your child's photo and watch the magic happen! Transform them into their dream career with stunning AI-powered realism.",
    cta: "Start the Magic",
    ctaSub: "Free • No signup required",
    stats: [
      { label: "Photos Created", value: "50K+" },
      { label: "Happy Kids", value: "99%" },
      { label: "Careers Available", value: "30+" },
    ],
  },
  ar: {
    badge: "✨ تحويل الصور بالذكاء الاصطناعي",
    title: "ماذا ستصبح",
    titleHighlight: "في المستقبل؟",
    subtitle: "ارفع صورة طفلك وشاهد السحر! حوّله إلى مهنة أحلامه بواقعية مذهلة.",
    cta: "ابدأ السحر",
    ctaSub: "مجاني • لا يتطلب تسجيل",
    stats: [
      { label: "صورة تم إنشاؤها", value: "50K+" },
      { label: "أطفال سعداء", value: "99%" },
      { label: "مهنة متاحة", value: "30+" },
    ],
  },
};

const floatingEmojis = ["👨‍🚀", "👩‍⚕️", "👨‍🍳", "👩‍🏫", "👨‍✈️", "👩‍🔬", "👮", "🦸"];

export function Hero({ locale }: HeroProps) {
  const t = content[locale];
  const isRtl = locale === "ar";

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-violet-50 via-purple-50 to-pink-50 dark:from-violet-950 dark:via-purple-950 dark:to-pink-950">
      {/* Animated background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-20 left-10 w-64 h-64 bg-purple-300/30 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -30, 0], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-20 right-10 w-80 h-80 bg-pink-300/30 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ x: [0, 20, 0], y: [0, 30, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute top-1/2 left-1/3 w-48 h-48 bg-amber-300/20 rounded-full blur-3xl"
        />
      </div>

      {/* Floating emoji decorations */}
      {floatingEmojis.map((emoji, i) => (
        <motion.div
          key={i}
          className="absolute text-3xl select-none pointer-events-none"
          style={{
            left: `${10 + (i * 11) % 80}%`,
            top: `${10 + (i * 17) % 70}%`,
          }}
          animate={{
            y: [0, -15, 0],
            rotate: [0, 10, -10, 0],
            opacity: [0.4, 0.8, 0.4],
          }}
          transition={{
            duration: 4 + i,
            repeat: Infinity,
            delay: i * 0.5,
            ease: "easeInOut",
          }}
        >
          {emoji}
        </motion.div>
      ))}

      {/* Hero content */}
      <div className={`relative z-10 container mx-auto px-4 text-center ${isRtl ? "rtl" : "ltr"}`}>
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 bg-white/80 dark:bg-white/10 backdrop-blur-sm border border-purple-200/50 rounded-full px-4 py-2 mb-8 shadow-lg"
        >
          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
          <span className="text-sm font-semibold bg-gradient-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent">
            {t.badge}
          </span>
        </motion.div>

        {/* Main heading */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl md:text-7xl lg:text-8xl font-black mb-6 leading-tight"
        >
          <span className="text-[var(--foreground)]">{t.title} </span>
          <span className="gradient-text block md:inline">{t.titleHighlight}</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg md:text-xl text-[var(--muted-foreground)] mb-10 max-w-2xl mx-auto leading-relaxed"
        >
          {t.subtitle}
        </motion.p>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col items-center gap-3"
        >
          <Link href="/generate">
            <Button size="xl" variant="magic" className="group text-lg px-12 py-5 h-auto rounded-2xl">
              <Sparkles className="h-5 w-5 group-hover:animate-spin" />
              {t.cta}
              <ArrowRight className={`h-5 w-5 transition-transform group-hover:translate-x-1 ${isRtl ? "rotate-180" : ""}`} />
            </Button>
          </Link>
          <span className="text-sm text-[var(--muted-foreground)]">{t.ctaSub}</span>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.5 }}
          className="flex justify-center gap-8 mt-16 flex-wrap"
        >
          {t.stats.map((stat, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.05 }}
              className="text-center bg-white/60 dark:bg-white/5 backdrop-blur-sm rounded-2xl px-6 py-4 border border-white/50"
            >
              <div className="text-3xl font-black gradient-text">{stat.value}</div>
              <div className="text-sm text-[var(--muted-foreground)] font-medium">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <div className="w-6 h-10 rounded-full border-2 border-[var(--muted-foreground)]/30 flex justify-center pt-2">
          <div className="w-1 h-3 bg-[var(--muted-foreground)]/50 rounded-full" />
        </div>
      </motion.div>
    </section>
  );
}
