"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Download, Share2, RotateCcw, Heart, Printer, Mail, QrCode, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn, downloadFile } from "@/lib/utils";
import type { GeneratedImage } from "@/types";

const Confetti = dynamic(() => import("react-confetti"), { ssr: false });

interface ResultViewerProps {
  image: GeneratedImage;
  originalImageUrl?: string;
  locale: "en" | "ar";
  onGenerateAgain: () => void;
}

const t = {
  en: {
    title: "🎉 Your Future Is Here!",
    subtitle: "Amazing! Look at this future",
    download: "Download",
    share: "Share",
    print: "Print",
    email: "Send Email",
    qr: "QR Code",
    certificate: "Certificate",
    again: "Generate Again",
    save: "Save",
    compare: "Before / After",
    emailPlaceholder: "Parent's email...",
    send: "Send",
    emailSent: "Email sent! ✅",
    shareMsg: "Look at my future career!",
  },
  ar: {
    title: "🎉 مستقبلك هنا!",
    subtitle: "رائع! انظر إلى هذا المستقبل",
    download: "تحميل",
    share: "مشاركة",
    print: "طباعة",
    email: "إرسال بريد",
    qr: "رمز QR",
    certificate: "شهادة",
    again: "توليد مرة أخرى",
    save: "حفظ",
    compare: "قبل / بعد",
    emailPlaceholder: "بريد ولي الأمر...",
    send: "إرسال",
    emailSent: "تم الإرسال! ✅",
    shareMsg: "انظر إلى مهنتي المستقبلية!",
  },
};

export function ResultViewer({ image, originalImageUrl, locale, onGenerateAgain }: ResultViewerProps) {
  const [showConfetti, setShowConfetti] = useState(true);
  const [showCompare, setShowCompare] = useState(false);
  const [emailDialog, setEmailDialog] = useState(false);
  const [qrDialog, setQrDialog] = useState(false);
  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const text = t[locale];
  const isRtl = locale === "ar";

  const handleDownload = async () => {
    if (image.generatedImageUrl) {
      const response = await fetch(`/api/download?id=${image.id}`);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      downloadFile(url, `future-me-${image.career?.slug ?? "photo"}.jpg`);
      URL.revokeObjectURL(url);
    }
  };

  const handleShare = async () => {
    const careerName = locale === "ar" ? image.career?.nameAr : image.career?.nameEn;
    const shareData = {
      title: `Future Me - ${careerName}`,
      text: `${text.shareMsg} 🌟 #FutureMeAI`,
      url: `${window.location.origin}/result/${image.id}`,
    };

    if (navigator.share) {
      await navigator.share(shareData);
    } else {
      await navigator.clipboard.writeText(shareData.url);
      alert("Link copied!");
    }
  };

  const handleSendEmail = async () => {
    if (!email) return;
    const res = await fetch("/api/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, imageId: image.id, locale }),
    });
    if (res.ok) {
      setEmailSent(true);
      setTimeout(() => { setEmailDialog(false); setEmailSent(false); }, 2000);
    }
  };

  const careerName = locale === "ar" ? image.career?.nameAr : image.career?.nameEn;

  return (
    <div className={cn("min-h-screen bg-gradient-to-br from-violet-50 via-purple-50 to-pink-50 dark:from-violet-950 dark:via-purple-950 dark:to-pink-950 py-8 px-4", isRtl && "rtl")}>
      {showConfetti && (
        <Confetti
          recycle={false}
          numberOfPieces={200}
          onConfettiComplete={() => setShowConfetti(false)}
          colors={["#7C3AED", "#EC4899", "#F59E0B", "#10B981", "#3B82F6"]}
        />
      )}

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-3xl md:text-4xl font-black gradient-text mb-2">{text.title}</h1>
          <p className="text-[var(--muted-foreground)]">
            {text.subtitle} <strong style={{ color: image.career?.color }}>{careerName}</strong>!
          </p>
        </motion.div>

        {/* Generated image */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="relative rounded-3xl overflow-hidden shadow-2xl group"
        >
          <div className="relative aspect-square w-full">
            <Image
              src={image.generatedImageUrl}
              alt={`Future ${careerName}`}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 600px"
              priority
            />
          </div>

          {/* Career label overlay */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-6">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{image.career?.icon}</span>
              <div>
                <div className="text-white font-black text-xl">{locale === "en" ? "Future" : "مستقبل"} {careerName}</div>
                <div className="text-white/70 text-sm">Future Me AI ✨</div>
              </div>
            </div>
          </div>

          {/* Like button */}
          <motion.button
            whileTap={{ scale: 0.8 }}
            onClick={() => setIsLiked(!isLiked)}
            className="absolute top-4 right-4 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg"
          >
            <Heart className={cn("h-5 w-5 transition-colors", isLiked ? "fill-red-500 text-red-500" : "text-gray-400")} />
          </motion.button>
        </motion.div>

        {/* Before/After compare toggle */}
        {originalImageUrl && (
          <Button variant="outline" onClick={() => setShowCompare(!showCompare)} className="w-full">
            {showCompare ? "↩ Back to Result" : `⇄ ${text.compare}`}
          </Button>
        )}

        <AnimatePresence>
          {showCompare && originalImageUrl && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="grid grid-cols-2 gap-3"
            >
              <div className="rounded-2xl overflow-hidden">
                <div className="bg-black/70 text-white text-center py-1 text-xs font-semibold">{locale === "en" ? "Before" : "قبل"}</div>
                <div className="relative aspect-square">
                  <Image src={originalImageUrl} alt="Original" fill className="object-cover" sizes="300px" />
                </div>
              </div>
              <div className="rounded-2xl overflow-hidden">
                <div className="bg-gradient-to-r from-violet-500 to-pink-500 text-white text-center py-1 text-xs font-semibold">{locale === "en" ? "After ✨" : "بعد ✨"}</div>
                <div className="relative aspect-square">
                  <Image src={image.generatedImageUrl} alt="Generated" fill className="object-cover" sizes="300px" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-3 gap-3"
        >
          <Button onClick={handleDownload} variant="magic" className="flex-col h-auto py-3 gap-1">
            <Download className="h-5 w-5" />
            <span className="text-xs">{text.download}</span>
          </Button>
          <Button onClick={handleShare} variant="gradient" className="flex-col h-auto py-3 gap-1">
            <Share2 className="h-5 w-5" />
            <span className="text-xs">{text.share}</span>
          </Button>
          <Button onClick={() => setEmailDialog(true)} variant="outline" className="flex-col h-auto py-3 gap-1">
            <Mail className="h-5 w-5" />
            <span className="text-xs">{text.email}</span>
          </Button>
        </motion.div>

        <div className="grid grid-cols-3 gap-3">
          <Button onClick={() => window.print()} variant="outline" className="flex-col h-auto py-3 gap-1">
            <Printer className="h-5 w-5" />
            <span className="text-xs">{text.print}</span>
          </Button>
          <Button onClick={() => setQrDialog(true)} variant="outline" className="flex-col h-auto py-3 gap-1">
            <QrCode className="h-5 w-5" />
            <span className="text-xs">{text.qr}</span>
          </Button>
          <Button asChild variant="outline" className="flex-col h-auto py-3 gap-1">
            <a href={`/api/certificate?id=${image.id}&locale=${locale}`} target="_blank" rel="noopener noreferrer">
              <Award className="h-5 w-5" />
              <span className="text-xs">{text.certificate}</span>
            </a>
          </Button>
        </div>

        {/* Generate Again */}
        <Button onClick={onGenerateAgain} variant="outline" size="lg" className="w-full">
          <RotateCcw className="h-4 w-4" />
          {text.again}
        </Button>
      </div>

      {/* Email Dialog */}
      <Dialog open={emailDialog} onOpenChange={setEmailDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{locale === "en" ? "Send by Email" : "إرسال بالبريد"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              type="email"
              placeholder={text.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button onClick={handleSendEmail} variant="magic" className="w-full" disabled={emailSent}>
              {emailSent ? text.emailSent : text.send}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* QR Dialog */}
      <Dialog open={qrDialog} onOpenChange={setQrDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{locale === "en" ? "Scan to Download" : "امسح للتحميل"}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <img
              src={`/api/qr?url=${encodeURIComponent(`${window.location?.origin ?? ""}/result/${image.id}`)}`}
              alt="QR Code"
              className="w-48 h-48 rounded-2xl"
            />
            <p className="text-sm text-[var(--muted-foreground)] text-center">
              {locale === "en" ? "Parents can scan this QR code to download the image on their phone" : "يمكن لولي الأمر مسح رمز QR لتحميل الصورة على هاتفه"}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
