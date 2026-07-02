"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Printer, Download } from "lucide-react";
import type { GeneratedImage } from "@/types";
import { formatDate } from "@/lib/utils";

interface CertificateTemplateProps {
  image: GeneratedImage;
  childName?: string;
  locale: "en" | "ar";
}

export function CertificateTemplate({ image, childName, locale }: CertificateTemplateProps) {
  const certRef = useRef<HTMLDivElement>(null);
  const isRtl = locale === "ar";
  const careerName = locale === "ar" ? image.career?.nameAr : image.career?.nameEn;

  return (
    <div className={isRtl ? "rtl" : "ltr"}>
      {/* Certificate */}
      <div
        ref={certRef}
        className="w-full max-w-3xl mx-auto bg-white rounded-3xl overflow-hidden shadow-2xl border-4 border-purple-300 relative"
        style={{ aspectRatio: "1.414/1" }}
      >
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-50 via-white to-pink-50" />

        {/* Border decoration */}
        <div className="absolute inset-3 border-2 border-purple-200 rounded-2xl pointer-events-none" />

        {/* Content */}
        <div className="relative flex h-full">
          {/* Image side */}
          <div className="w-2/5 p-8 flex items-center justify-center">
            <div className="relative">
              <img
                src={image.generatedImageUrl}
                alt={careerName}
                className="w-full rounded-2xl shadow-xl border-4 border-purple-300"
              />
              <div className="absolute -bottom-3 -right-3 text-4xl">
                {image.career?.icon}
              </div>
            </div>
          </div>

          {/* Text side */}
          <div className="w-3/5 p-8 flex flex-col justify-center items-center text-center">
            <div className="text-purple-500 text-sm font-bold tracking-widest uppercase mb-2">
              ✨ Future Me AI ✨
            </div>
            <h1 className="text-2xl font-black gradient-text mb-4">
              {locale === "en" ? "Certificate of Future Achievement" : "شهادة الإنجاز المستقبلي"}
            </h1>

            <div className="text-gray-500 mb-2">
              {locale === "en" ? "This certifies that" : "نشهد بأن"}
            </div>
            <div className="text-3xl font-black text-gray-800 border-b-2 border-purple-300 pb-2 mb-4 min-w-40 text-center">
              {childName || (locale === "en" ? "Future Star" : "نجم المستقبل")}
            </div>
            <div className="text-gray-500 mb-1">
              {locale === "en" ? "will become an amazing" : "سيصبح"}
            </div>
            <div className="text-2xl font-black mb-6" style={{ color: image.career?.color }}>
              {locale === "en" ? `Future ${careerName}` : `${careerName} المستقبلي`}
            </div>

            <div className="text-sm text-gray-400">
              {formatDate(image.createdAt, locale)}
            </div>
          </div>
        </div>

        {/* Corner stars */}
        {["top-4 left-4", "top-4 right-4", "bottom-4 left-4", "bottom-4 right-4"].map((pos, i) => (
          <div key={i} className={`absolute ${pos} text-2xl`}>⭐</div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3 mt-4 justify-center">
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          {locale === "en" ? "Print" : "طباعة"}
        </Button>
        <Button
          variant="magic"
          asChild
        >
          <a href={`/api/certificate?id=${image.id}&locale=${locale}`} target="_blank" rel="noopener noreferrer">
            <Download className="h-4 w-4" />
            {locale === "en" ? "Download Certificate" : "تحميل الشهادة"}
          </a>
        </Button>
      </div>
    </div>
  );
}
