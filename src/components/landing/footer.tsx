"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";

interface FooterProps {
  locale: "en" | "ar";
}

export function Footer({ locale }: FooterProps) {
  const isRtl = locale === "ar";
  const year = new Date().getFullYear();

  return (
    <footer className={`bg-gray-950 text-gray-300 py-16 px-4 ${isRtl ? "rtl" : "ltr"}`}>
      <div className="container mx-auto max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <span className="text-white font-black text-xl">Future Me AI</span>
            </div>
            <p className="text-gray-400 leading-relaxed max-w-xs">
              {locale === "en"
                ? "Transforming children's dreams into reality with the power of AI. Making magical moments for families worldwide."
                : "تحويل أحلام الأطفال إلى واقع بقوة الذكاء الاصطناعي. صنع لحظات سحرية للعائلات حول العالم."}
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-white font-bold mb-4">{locale === "en" ? "Product" : "المنتج"}</h4>
            <ul className="space-y-2">
              {[
                { href: "/generate", label: locale === "en" ? "Get Started" : "ابدأ الآن" },
                { href: "/careers", label: locale === "en" ? "Careers" : "المهن" },
                { href: "/pricing", label: locale === "en" ? "Pricing" : "الأسعار" },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-gray-400 hover:text-white transition-colors text-sm">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-4">{locale === "en" ? "Company" : "الشركة"}</h4>
            <ul className="space-y-2">
              {[
                { href: "/about", label: locale === "en" ? "About" : "عن الشركة" },
                { href: "/privacy", label: locale === "en" ? "Privacy Policy" : "سياسة الخصوصية" },
                { href: "/terms", label: locale === "en" ? "Terms of Service" : "شروط الخدمة" },
                { href: "/contact", label: locale === "en" ? "Contact" : "اتصل بنا" },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-gray-400 hover:text-white transition-colors text-sm">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-500 text-sm">
            © {year} Future Me AI. {locale === "en" ? "All rights reserved." : "جميع الحقوق محفوظة."}
          </p>
          <p className="text-gray-600 text-xs">
            {locale === "en" ? "Made with ❤️ for children worldwide" : "صُنع بـ ❤️ للأطفال في جميع أنحاء العالم"}
          </p>
        </div>
      </div>
    </footer>
  );
}
