"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { useSafeAuth } from "@/hooks/use-safe-auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";
import { useLocale } from "@/hooks/use-locale";

export function Navbar() {
  const { isSignedIn } = useSafeAuth();
  const { locale, setLocale, isRtl } = useLocale();

  return (
    <nav className={`sticky top-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-[var(--border)] ${isRtl ? "rtl" : "ltr"}`}>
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
            <Link href="/generate">
              <Button variant="magic" size="sm">
                <Sparkles className="h-4 w-4" />
                {locale === "en" ? "Try Free" : "جرّب مجاناً"}
              </Button>
            </Link>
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
  );
}
