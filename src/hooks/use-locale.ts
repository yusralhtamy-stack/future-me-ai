"use client";

import { useState, useEffect } from "react";
import type { Locale } from "@/types";
import { getDirection } from "@/lib/utils";

export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const stored = localStorage.getItem("locale") as Locale | null;
    const browserLocale = navigator.language.startsWith("ar") ? "ar" : "en";
    const initial = stored ?? browserLocale;
    setLocaleState(initial);
    document.documentElement.lang = initial;
    document.documentElement.dir = getDirection(initial);
  }, []);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    localStorage.setItem("locale", l);
    document.documentElement.lang = l;
    document.documentElement.dir = getDirection(l);
  };

  return { locale, setLocale, direction: getDirection(locale), isRtl: locale === "ar" };
}
