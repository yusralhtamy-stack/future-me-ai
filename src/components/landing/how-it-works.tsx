"use client";

import { motion } from "framer-motion";
import { Camera, Briefcase, Sparkles, Download } from "lucide-react";

interface HowItWorksProps {
  locale: "en" | "ar";
}

const steps = {
  en: [
    { icon: Camera, title: "Take or Upload Photo", desc: "Take a quick selfie or upload a photo of your child.", color: "bg-purple-500", num: "01" },
    { icon: Briefcase, title: "Choose a Career", desc: "Pick from 30+ amazing careers — doctor, astronaut, superhero and more!", color: "bg-pink-500", num: "02" },
    { icon: Sparkles, title: "AI Creates Magic", desc: "Our AI transforms the photo in seconds while keeping your child's identity.", color: "bg-amber-500", num: "03" },
    { icon: Download, title: "Download & Share", desc: "Download the magical photo and share with family and friends!", color: "bg-emerald-500", num: "04" },
  ],
  ar: [
    { icon: Camera, title: "التقط أو ارفع الصورة", desc: "التقط صورة سريعة أو ارفع صورة طفلك.", color: "bg-purple-500", num: "01" },
    { icon: Briefcase, title: "اختر مهنة", desc: "اختر من أكثر من 30 مهنة رائعة!", color: "bg-pink-500", num: "02" },
    { icon: Sparkles, title: "الذكاء الاصطناعي يصنع السحر", desc: "يحول الذكاء الاصطناعي الصورة في ثوانٍ مع الحفاظ على هوية طفلك.", color: "bg-amber-500", num: "03" },
    { icon: Download, title: "تحميل ومشاركة", desc: "حمّل الصورة السحرية وشاركها مع العائلة والأصدقاء!", color: "bg-emerald-500", num: "04" },
  ],
};

export function HowItWorks({ locale }: HowItWorksProps) {
  const t = steps[locale];
  const isRtl = locale === "ar";

  return (
    <section className={`py-24 px-4 ${isRtl ? "rtl" : "ltr"}`}>
      <div className="container mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-4xl mb-4 block">🪄</span>
          <h2 className="text-4xl md:text-5xl font-black mb-4">
            {locale === "en" ? "How It Works" : "كيف يعمل"}
          </h2>
          <p className="text-[var(--muted-foreground)] text-lg">
            {locale === "en" ? "4 simple steps to create magic" : "4 خطوات بسيطة لصنع السحر"}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {t.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="text-center"
            >
              <div className="relative inline-block mb-6">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  className={`${step.color} w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-lg`}
                >
                  <step.icon className="h-8 w-8 text-white" />
                </motion.div>
                <div className="absolute -top-2 -right-2 w-7 h-7 bg-[var(--foreground)] text-[var(--background)] rounded-full flex items-center justify-center text-xs font-black">
                  {i + 1}
                </div>
              </div>
              <h3 className="text-lg font-bold mb-2">{step.title}</h3>
              <p className="text-[var(--muted-foreground)] text-sm leading-relaxed">{step.desc}</p>

              {/* Connector arrow */}
              {i < t.length - 1 && (
                <div className={`hidden lg:block absolute top-8 ${isRtl ? "left-0" : "right-0"} w-8 text-[var(--muted-foreground)] text-2xl`}>
                  {isRtl ? "←" : "→"}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
