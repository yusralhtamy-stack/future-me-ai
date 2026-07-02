"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Heart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { CAREER_CATEGORIES } from "@/config/careers";
import type { Career, CareerCategory } from "@/types";

interface CareerGridProps {
  careers: Career[];
  onSelect: (career: Career) => void;
  locale: "en" | "ar";
}

export function CareerGrid({ careers, onSelect, locale }: CareerGridProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CareerCategory | "all">("all");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const isRtl = locale === "ar";

  const filtered = useMemo(() => {
    return careers.filter((c) => {
      const name = locale === "ar" ? c.nameAr : c.nameEn;
      const matchSearch = search === "" || name.toLowerCase().includes(search.toLowerCase());
      const matchCat = selectedCategory === "all" || c.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [careers, search, selectedCategory, locale]);

  const categories = useMemo(() => {
    const used = [...new Set(careers.map((c) => c.category))];
    return used;
  }, [careers]);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className={cn("space-y-6", isRtl && "rtl")}>
      {/* Search */}
      <div className="relative">
        <Search className={cn("absolute top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted-foreground)]", isRtl ? "right-3" : "left-3")} />
        <Input
          placeholder={locale === "en" ? "Search careers..." : "ابحث عن مهنة..."}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={cn("h-12 text-base", isRtl ? "pr-10" : "pl-10")}
        />
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "px-4 py-1.5 rounded-full text-sm font-semibold transition-all duration-200",
            selectedCategory === "all"
              ? "bg-gradient-to-r from-violet-500 to-pink-500 text-white shadow-md"
              : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--border)]"
          )}
        >
          {locale === "en" ? "All" : "الكل"}
        </button>
        {categories.map((cat) => {
          const info = CAREER_CATEGORIES[cat];
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-semibold transition-all duration-200 flex items-center gap-1",
                selectedCategory === cat
                  ? "text-white shadow-md"
                  : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--border)]"
              )}
              style={selectedCategory === cat ? { background: info.color } : {}}
            >
              <span>{info.icon}</span>
              {locale === "ar" ? info.nameAr : info.nameEn}
            </button>
          );
        })}
      </div>

      {/* Results count */}
      <div className="text-sm text-[var(--muted-foreground)]">
        {locale === "en" ? `${filtered.length} careers available` : `${filtered.length} مهنة متاحة`}
      </div>

      {/* Career grid */}
      <AnimatePresence>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filtered.map((career, i) => (
            <motion.button
              key={career.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: i * 0.03 }}
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(career)}
              className={cn(
                "relative p-4 rounded-2xl text-center cursor-pointer group",
                "bg-gradient-to-br",
                `border-2 border-transparent hover:border-[${career.color}]`,
                "shadow-sm hover:shadow-lg transition-all duration-200",
                "bg-white dark:bg-white/5"
              )}
              style={{ "--career-color": career.color } as React.CSSProperties}
            >
              {/* Favorite button */}
              <button
                onClick={(e) => toggleFavorite(career.id, e)}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Heart
                  className={cn(
                    "h-4 w-4 transition-colors",
                    favorites.has(career.id) ? "fill-red-500 text-red-500" : "text-gray-300 hover:text-red-400"
                  )}
                />
              </button>

              {/* Emoji icon */}
              <motion.div
                whileHover={{ rotate: [0, -10, 10, 0], scale: 1.2 }}
                className="text-4xl mb-2 select-none"
              >
                {career.icon}
              </motion.div>

              <div
                className="text-sm font-bold truncate"
                style={{ color: career.color }}
              >
                {locale === "ar" ? career.nameAr : career.nameEn}
              </div>

              {/* Category badge */}
              <div className="mt-1">
                <span className="text-xs text-[var(--muted-foreground)] capitalize">
                  {CAREER_CATEGORIES[career.category]?.icon}
                </span>
              </div>

              {/* Hover glow */}
              <div
                className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-10 transition-opacity pointer-events-none"
                style={{ background: career.color }}
              />
            </motion.button>
          ))}
        </div>
      </AnimatePresence>

      {filtered.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16 text-[var(--muted-foreground)]"
        >
          <span className="text-5xl block mb-4">🔍</span>
          <p className="text-lg font-semibold">
            {locale === "en" ? "No careers found" : "لا توجد مهن"}
          </p>
          <p className="text-sm mt-1">
            {locale === "en" ? "Try a different search term" : "جرّب مصطلح بحث مختلف"}
          </p>
        </motion.div>
      )}
    </div>
  );
}
