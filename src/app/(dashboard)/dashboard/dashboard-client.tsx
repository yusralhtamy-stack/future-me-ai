"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { UserButton } from "@clerk/nextjs";
import { Sparkles, Download, Trash2, RotateCcw, Grid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useLocale } from "@/hooks/use-locale";
import { formatDate, downloadFile } from "@/lib/utils";
import type { User, GeneratedImage } from "@/types";

interface DashboardClientProps {
  user: User;
  images: GeneratedImage[];
}

export function DashboardClient({ user, images: initialImages }: DashboardClientProps) {
  const { locale, isRtl } = useLocale();
  const [images, setImages] = useState(initialImages);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const handleDelete = async (id: string) => {
    if (!confirm(locale === "en" ? "Delete this image?" : "حذف هذه الصورة؟")) return;
    await fetch("/api/images", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleDownload = async (image: GeneratedImage) => {
    const res = await fetch(`/api/download?id=${image.id}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    downloadFile(url, `future-me-${image.career?.slug ?? "photo"}.jpg`);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`min-h-screen bg-[var(--background)] ${isRtl ? "rtl" : "ltr"}`}>
      {/* Header */}
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-[var(--border)]">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="font-black gradient-text">Future Me AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/generate">
              <Button variant="magic" size="sm">
                <Sparkles className="h-4 w-4" />
                {locale === "en" ? "Create New" : "إنشاء جديد"}
              </Button>
            </Link>
            {!!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && <UserButton />}
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Welcome */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-black mb-1">
            {locale === "en" ? `Welcome back${user.name ? `, ${user.name}` : ""}! 👋` : `مرحباً بعودتك${user.name ? `، ${user.name}` : ""}! 👋`}
          </h1>
          <p className="text-[var(--muted-foreground)]">
            {locale === "en"
              ? `You have ${images.length} magical photos`
              : `لديك ${images.length} صورة سحرية`}
          </p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: locale === "en" ? "Total Photos" : "إجمالي الصور", value: images.length, icon: "🖼️" },
            { label: locale === "en" ? "This Month" : "هذا الشهر", value: images.filter(img => new Date(img.createdAt).getMonth() === new Date().getMonth()).length, icon: "📅" },
            { label: locale === "en" ? "Careers Tried" : "مهن جربتها", value: new Set(images.map(img => img.careerId)).size, icon: "🎯" },
            { label: locale === "en" ? "Favorite" : "المفضل", value: "⭐", icon: "💫" },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="text-center p-4">
                <CardContent className="p-0">
                  <div className="text-3xl mb-2">{stat.icon}</div>
                  <div className="text-2xl font-black gradient-text">{stat.value}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">{stat.label}</div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Gallery header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{locale === "en" ? "My Photo Gallery" : "معرض صوري"}</h2>
          <div className="flex gap-2">
            <button onClick={() => setViewMode("grid")} className={`p-2 rounded-lg transition-colors ${viewMode === "grid" ? "bg-[var(--muted)]" : "hover:bg-[var(--muted)]"}`}>
              <Grid className="h-4 w-4" />
            </button>
            <button onClick={() => setViewMode("list")} className={`p-2 rounded-lg transition-colors ${viewMode === "list" ? "bg-[var(--muted)]" : "hover:bg-[var(--muted)]"}`}>
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>

        {images.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-24"
          >
            <span className="text-6xl block mb-4">🎭</span>
            <h3 className="text-xl font-bold mb-2">
              {locale === "en" ? "No photos yet!" : "لا توجد صور بعد!"}
            </h3>
            <p className="text-[var(--muted-foreground)] mb-6">
              {locale === "en" ? "Create your first magical career photo!" : "أنشئ أول صورة مهنية سحرية!"}
            </p>
            <Link href="/generate">
              <Button variant="magic">
                <Sparkles className="h-4 w-4" />
                {locale === "en" ? "Create Now" : "أنشئ الآن"}
              </Button>
            </Link>
          </motion.div>
        ) : (
          <div className={viewMode === "grid" ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" : "space-y-4"}>
            {images.map((image, i) => (
              <motion.div
                key={image.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className={viewMode === "grid" ? "group relative" : "flex gap-4 items-center p-4 rounded-2xl border border-[var(--border)] hover:shadow-md transition-shadow"}
              >
                {viewMode === "grid" ? (
                  <>
                    <div className="relative aspect-square rounded-2xl overflow-hidden shadow-md">
                      <Image
                        src={image.generatedImageUrl}
                        alt={image.career?.nameEn ?? "Generated"}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 768px) 50vw, 25vw"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute bottom-0 inset-x-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="flex gap-2">
                          <button onClick={() => handleDownload(image)} className="flex-1 bg-white/20 backdrop-blur-sm text-white p-2 rounded-lg text-xs flex items-center justify-center gap-1 hover:bg-white/30 transition-colors">
                            <Download className="h-3 w-3" />
                          </button>
                          <button onClick={() => handleDelete(image.id)} className="bg-red-500/80 text-white p-2 rounded-lg text-xs hover:bg-red-600/80 transition-colors">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="flex items-center gap-1 text-sm font-semibold truncate">
                        <span>{image.career?.icon}</span>
                        <span>{locale === "ar" ? image.career?.nameAr : image.career?.nameEn}</span>
                      </div>
                      <div className="text-xs text-[var(--muted-foreground)]">{formatDate(image.createdAt, locale)}</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden flex-shrink-0">
                      <Image src={image.generatedImageUrl} alt="" fill className="object-cover" sizes="64px" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 font-semibold">
                        <span>{image.career?.icon}</span>
                        <span>{locale === "ar" ? image.career?.nameAr : image.career?.nameEn}</span>
                      </div>
                      <div className="text-sm text-[var(--muted-foreground)]">{formatDate(image.createdAt, locale)}</div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleDownload(image)}>
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(image.id)} className="text-red-500 hover:text-red-600 hover:bg-red-50">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
