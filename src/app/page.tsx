"use client";

import { Hero } from "@/components/landing/hero";
import { ExamplesGallery } from "@/components/landing/examples-gallery";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Features } from "@/components/landing/features";
import { Testimonials } from "@/components/landing/testimonials";
import { Footer } from "@/components/landing/footer";
import { useLocale } from "@/hooks/use-locale";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserButton } from "@clerk/nextjs";
import { useSafeAuth } from "@/hooks/use-safe-auth";

export default function HomePage() {
  const { locale, setLocale, isRtl } = useLocale();
  const { isSignedIn } = useSafeAuth();

  return (
    <div className={isRtl ? "rtl" : "ltr"}>
      {/* Sticky nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-white/20">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow-md">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="font-black text-lg gradient-text">Future Me AI</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setLocale(locale === "en" ? "ar" : "en")}
              className="px-3 py-1.5 rounded-lg text-sm font-semibold text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition-colors"
            >
              {locale === "en" ? "العربية" : "English"}
            </button>
            {!isSignedIn ? (
              <>
                <Link href="/sign-in">
                  <Button variant="ghost" size="sm">{locale === "en" ? "Sign in" : "تسجيل الدخول"}</Button>
                </Link>
                <Link href="/generate">
                  <Button variant="magic" size="sm">
                    <Sparkles className="h-4 w-4" />
                    {locale === "en" ? "Try Free" : "جرّب مجاناً"}
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link href="/dashboard">
                  <Button variant="ghost" size="sm">{locale === "en" ? "Dashboard" : "لوحة التحكم"}</Button>
                </Link>
                <UserButton />
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Page content with nav offset */}
      <div className="pt-16">
        <Hero locale={locale} />
        <ExamplesGallery locale={locale} />
        <HowItWorks locale={locale} />
        <Features locale={locale} />
        <Testimonials locale={locale} />
        <Footer locale={locale} />
      </div>
    </div>
  );
}
