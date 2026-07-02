export const APP_CONFIG = {
  name: "Future Me AI",
  tagline: "What Will You Become?",
  taglineAr: "ماذا ستصبح في المستقبل؟",
  description: "Transform your child's photo into their dream career",
  descriptionAr: "حوّل صورة طفلك إلى مهنة أحلامه",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  maxUploadSizeMB: Number(process.env.MAX_UPLOAD_SIZE_MB ?? 10),
  maxUploadSizeBytes: Number(process.env.MAX_UPLOAD_SIZE_MB ?? 10) * 1024 * 1024,
  supportedFormats: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  generationTimeout: 120_000,
  rateLimit: {
    max: Number(process.env.RATE_LIMIT_MAX ?? 10),
    window: Number(process.env.RATE_LIMIT_WINDOW ?? 3_600_000),
  },
  adminIds: (process.env.ADMIN_USER_IDS ?? "").split(",").filter(Boolean),
} as const;

export const LOADING_MESSAGES = {
  en: [
    "Finding your future...",
    "Preparing your career outfit...",
    "Building the perfect environment...",
    "Creating magic just for you...",
    "Almost ready...",
    "Adding final touches...",
    "Your future is almost here...",
    "Making you look amazing...",
    "The AI is working hard...",
    "Crafting your destiny...",
  ],
  ar: [
    "نبحث عن مستقبلك...",
    "نحضّر زي مهنتك...",
    "نبني البيئة المثالية...",
    "نصنع السحر من أجلك...",
    "تقريباً جاهز...",
    "نضيف اللمسات الأخيرة...",
    "مستقبلك على وشك الوصول...",
    "نجعلك تبدو رائعاً...",
    "الذكاء الاصطناعي يعمل بجدية...",
    "نصنع قدرك...",
  ],
};

export const CAREER_LOADING_MESSAGES: Record<string, { en: string; ar: string }> = {
  doctor: { en: "Building your hospital...", ar: "نبني مستشفاك..." },
  astronaut: { en: "Launching into space...", ar: "نطلق نحو الفضاء..." },
  pilot: { en: "Preparing for takeoff...", ar: "نستعد للإقلاع..." },
  firefighter: { en: "Heading to the fire station...", ar: "نتجه إلى محطة الإطفاء..." },
  chef: { en: "Heating up the kitchen...", ar: "نسخّن المطبخ..." },
  scientist: { en: "Setting up the laboratory...", ar: "نجهّز المختبر..." },
  "football-player": { en: "Getting stadium ready...", ar: "نجهّز الملعب..." },
  superhero: { en: "Activating superpowers...", ar: "نفعّل القوى الخارقة..." },
  princess: { en: "Building your castle...", ar: "نبني قصرك..." },
  king: { en: "Preparing your throne...", ar: "نجهّز عرشك..." },
};
