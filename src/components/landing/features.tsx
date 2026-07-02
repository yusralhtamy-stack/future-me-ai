"use client";

import { motion } from "framer-motion";
import { Sparkles, Shield, Zap, Globe, Download, Share2 } from "lucide-react";

interface FeaturesProps {
  locale: "en" | "ar";
}

const features = {
  en: [
    { icon: Sparkles, title: "AI Magic", desc: "GPT-Image AI preserves your child's exact identity — face, smile, hair, and skin tone.", gradient: "from-purple-500 to-pink-500", bg: "bg-purple-50 dark:bg-purple-950" },
    { icon: Zap, title: "Lightning Fast", desc: "Get stunning results in under 60 seconds. Watch the transformation happen in real-time.", gradient: "from-amber-500 to-orange-500", bg: "bg-amber-50 dark:bg-amber-950" },
    { icon: Shield, title: "Safe & Secure", desc: "Children's photos are processed securely and never stored without permission.", gradient: "from-emerald-500 to-teal-500", bg: "bg-emerald-50 dark:bg-emerald-950" },
    { icon: Globe, title: "30+ Careers", desc: "From astronaut to chef, doctor to superhero — endless dream careers await.", gradient: "from-blue-500 to-cyan-500", bg: "bg-blue-50 dark:bg-blue-950" },
    { icon: Download, title: "Download & Print", desc: "High-quality downloads, printable certificates, and 4×6 photo prints ready to frame.", gradient: "from-rose-500 to-pink-500", bg: "bg-rose-50 dark:bg-rose-950" },
    { icon: Share2, title: "Share Everywhere", desc: "Share instantly on social media or email the magical photo to grandparents.", gradient: "from-violet-500 to-indigo-500", bg: "bg-violet-50 dark:bg-violet-950" },
  ],
  ar: [
    { icon: Sparkles, title: "سحر الذكاء الاصطناعي", desc: "الذكاء الاصطناعي يحافظ على هوية طفلك - الوجه، الابتسامة، الشعر، ولون البشرة.", gradient: "from-purple-500 to-pink-500", bg: "bg-purple-50 dark:bg-purple-950" },
    { icon: Zap, title: "سرعة البرق", desc: "احصل على نتائج مذهلة في أقل من 60 ثانية.", gradient: "from-amber-500 to-orange-500", bg: "bg-amber-50 dark:bg-amber-950" },
    { icon: Shield, title: "آمن ومحمي", desc: "صور الأطفال تُعالج بأمان ولا تُخزن بدون إذن.", gradient: "from-emerald-500 to-teal-500", bg: "bg-emerald-50 dark:bg-emerald-950" },
    { icon: Globe, title: "30+ مهنة", desc: "من رائد الفضاء إلى الطباخ، من الطبيب إلى البطل الخارق.", gradient: "from-blue-500 to-cyan-500", bg: "bg-blue-50 dark:bg-blue-950" },
    { icon: Download, title: "تحميل وطباعة", desc: "تحميل عالي الجودة وشهادات قابلة للطباعة.", gradient: "from-rose-500 to-pink-500", bg: "bg-rose-50 dark:bg-rose-950" },
    { icon: Share2, title: "شارك في كل مكان", desc: "شارك فوراً على وسائل التواصل الاجتماعي أو أرسل الصورة بالبريد.", gradient: "from-violet-500 to-indigo-500", bg: "bg-violet-50 dark:bg-violet-950" },
  ],
};

export function Features({ locale }: FeaturesProps) {
  const t = features[locale];
  const isRtl = locale === "ar";

  return (
    <section className={`py-24 px-4 bg-gradient-to-b from-white to-gray-50 dark:from-gray-950 dark:to-black ${isRtl ? "rtl" : "ltr"}`}>
      <div className="container mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-4xl mb-4 block">⚡</span>
          <h2 className="text-4xl md:text-5xl font-black mb-4">
            {locale === "en" ? "Why Kids Love It" : "لماذا يحب الأطفال ذلك"}
          </h2>
          <p className="text-[var(--muted-foreground)] text-lg max-w-2xl mx-auto">
            {locale === "en"
              ? "Built with love for kids, parents, and magical moments"
              : "بني بمحبة للأطفال والوالدين واللحظات السحرية"}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {t.map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className={`${feature.bg} rounded-3xl p-6 border border-white/50 dark:border-white/5 shadow-sm hover:shadow-lg transition-all duration-300`}
            >
              <div className={`inline-flex p-3 rounded-2xl bg-gradient-to-r ${feature.gradient} mb-4`}>
                <feature.icon className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
              <p className="text-[var(--muted-foreground)] text-sm leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
