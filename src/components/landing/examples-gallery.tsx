"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface ExamplesGalleryProps {
  locale: "en" | "ar";
}

const examples = [
  { emoji: "👨‍🚀", titleEn: "Astronaut", titleAr: "رائد فضاء", descEn: "Journey to space", descAr: "رحلة إلى الفضاء", gradient: "from-indigo-500 to-purple-600", bg: "from-indigo-50 to-purple-50 dark:from-indigo-950 dark:to-purple-950" },
  { emoji: "👩‍⚕️", titleEn: "Doctor", titleAr: "طبيبة", descEn: "Save lives daily", descAr: "إنقاذ الأرواح يومياً", gradient: "from-emerald-500 to-teal-600", bg: "from-emerald-50 to-teal-50 dark:from-emerald-950 dark:to-teal-950" },
  { emoji: "👨‍✈️", titleEn: "Pilot", titleAr: "طيار", descEn: "Fly the skies", descAr: "التحليق في السماء", gradient: "from-cyan-500 to-blue-600", bg: "from-cyan-50 to-blue-50 dark:from-cyan-950 dark:to-blue-950" },
  { emoji: "👩‍🔬", titleEn: "Scientist", titleAr: "عالِمة", descEn: "Discover the world", descAr: "اكتشاف العالم", gradient: "from-violet-500 to-purple-600", bg: "from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950" },
  { emoji: "🦸", titleEn: "Superhero", titleAr: "بطل خارق", descEn: "Save the world", descAr: "إنقاذ العالم", gradient: "from-orange-500 to-red-600", bg: "from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950" },
  { emoji: "👨‍🍳", titleEn: "Chef", titleAr: "طاهٍ", descEn: "Create culinary art", descAr: "ابتكار الفنون الطهوية", gradient: "from-amber-500 to-orange-600", bg: "from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950" },
];

export function ExamplesGallery({ locale }: ExamplesGalleryProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const isRtl = locale === "ar";

  return (
    <section className={`py-24 px-4 ${isRtl ? "rtl" : "ltr"}`}>
      <div className="container mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-4xl mb-4 block">🎭</span>
          <h2 className="text-4xl md:text-5xl font-black mb-4">
            {locale === "en" ? "Amazing Transformations" : "تحولات مذهلة"}
          </h2>
          <p className="text-[var(--muted-foreground)] text-lg max-w-2xl mx-auto">
            {locale === "en"
              ? "See what your child could become. The possibilities are endless!"
              : "انظر ماذا يمكن أن يصبح طفلك. الاحتمالات لا حدود لها!"}
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
          {examples.map((ex, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ scale: 1.05, y: -5 }}
              onHoverStart={() => setHoveredIndex(i)}
              onHoverEnd={() => setHoveredIndex(null)}
              className={cn(
                "relative overflow-hidden rounded-3xl cursor-pointer group",
                `bg-gradient-to-br ${ex.bg}`,
                "border border-white/50 dark:border-white/10",
                "shadow-lg hover:shadow-2xl transition-all duration-300"
              )}
            >
              <div className="p-8 flex flex-col items-center text-center">
                <motion.div
                  animate={hoveredIndex === i ? { scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] } : {}}
                  transition={{ duration: 0.5 }}
                  className="text-6xl mb-4 select-none"
                >
                  {ex.emoji}
                </motion.div>
                <h3 className={cn(
                  "text-xl font-black bg-gradient-to-r bg-clip-text text-transparent",
                  ex.gradient
                )}>
                  {locale === "en" ? ex.titleEn : ex.titleAr}
                </h3>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  {locale === "en" ? ex.descEn : ex.descAr}
                </p>
              </div>

              {/* Shine effect on hover */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/20 to-white/0 opacity-0 group-hover:opacity-100 pointer-events-none"
                transition={{ duration: 0.3 }}
              />

              {/* Corner decoration */}
              <div className={cn(
                "absolute top-3 right-3 w-6 h-6 rounded-full bg-gradient-to-r opacity-60",
                ex.gradient
              )} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
