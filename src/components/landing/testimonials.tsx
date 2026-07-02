"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

interface TestimonialsProps {
  locale: "en" | "ar";
}

const testimonials = {
  en: [
    { name: "Sarah M.", role: "Parent", text: "My daughter cried happy tears when she saw herself as a doctor! The quality is absolutely incredible.", rating: 5, emoji: "😭" },
    { name: "Ahmed K.", role: "School Teacher", text: "We used this at our school career day. The kids were absolutely amazed! Best activity we've ever done.", rating: 5, emoji: "🏫" },
    { name: "Maria L.", role: "Mall Manager", text: "Our photo booth with Future Me AI is the most popular attraction. Lines around the building every weekend!", rating: 5, emoji: "🛍️" },
    { name: "James R.", role: "Father of 3", text: "All three of my kids want different careers now — astronaut, doctor, and superhero. The photos are framed on our wall!", rating: 5, emoji: "🌟" },
    { name: "Fatima A.", role: "Event Organizer", text: "Used this at a birthday party. Every parent downloaded the image and shared it on Instagram. Viral moment!", rating: 5, emoji: "🎉" },
    { name: "David C.", role: "Playground Owner", text: "Revenue has increased 40% since we installed Future Me AI. Parents keep coming back with their kids.", rating: 5, emoji: "💰" },
  ],
  ar: [
    { name: "سارة م.", role: "والدة", text: "ابنتي بكت من الفرح حين رأت نفسها طبيبة! الجودة لا تصدق.", rating: 5, emoji: "😭" },
    { name: "أحمد ك.", role: "معلم مدرسة", text: "استخدمناه في يوم المهن بمدرستنا. الأطفال كانوا مذهولين!", rating: 5, emoji: "🏫" },
    { name: "ماريا ل.", role: "مديرة مول", text: "كشك الصور لدينا هو أكثر الأماكن جذباً. طوابير في كل نهاية أسبوع!", rating: 5, emoji: "🛍️" },
    { name: "جيمس ر.", role: "أب لثلاثة أطفال", text: "أولادي الثلاثة يريدون مهناً مختلفة الآن! الصور معلقة على جدارنا.", rating: 5, emoji: "🌟" },
    { name: "فاطمة أ.", role: "منظمة فعاليات", text: "استخدمناه في حفلة عيد ميلاد. كل الآباء شاركوا الصورة على إنستغرام!", rating: 5, emoji: "🎉" },
    { name: "داود ك.", role: "صاحب ملعب", text: "ارتفعت الإيرادات 40% منذ تركيب Future Me AI.", rating: 5, emoji: "💰" },
  ],
};

export function Testimonials({ locale }: TestimonialsProps) {
  const t = testimonials[locale];
  const isRtl = locale === "ar";

  return (
    <section className={`py-24 px-4 bg-gradient-to-b from-purple-50 to-white dark:from-purple-950/30 dark:to-black ${isRtl ? "rtl" : "ltr"}`}>
      <div className="container mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-4xl mb-4 block">💬</span>
          <h2 className="text-4xl md:text-5xl font-black mb-4">
            {locale === "en" ? "Parents & Kids Love It" : "الآباء والأطفال يحبونه"}
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {t.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className="bg-white dark:bg-white/5 rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100 dark:border-white/10"
            >
              <div className="flex items-center gap-1 mb-3">
                {Array.from({ length: item.rating }).map((_, j) => (
                  <Star key={j} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-[var(--foreground)] leading-relaxed mb-4 text-sm">{`"${item.text}"`}</p>
              <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-100 dark:border-white/10">
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-400 to-pink-400 flex items-center justify-center text-lg">
                  {item.emoji}
                </div>
                <div>
                  <div className="font-bold text-sm">{item.name}</div>
                  <div className="text-[var(--muted-foreground)] text-xs">{item.role}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
