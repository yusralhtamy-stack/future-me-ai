"use client";

import { useLocale } from "@/hooks/use-locale";
import { ResultViewer } from "@/components/result/result-viewer";
import { useRouter } from "next/navigation";
import type { GeneratedImage } from "@/types";

interface ResultPageClientProps {
  image: GeneratedImage;
}

export function ResultPageClient({ image }: ResultPageClientProps) {
  const { locale } = useLocale();
  const router = useRouter();

  return (
    <ResultViewer
      image={image}
      locale={locale}
      onGenerateAgain={() => router.push("/generate")}
    />
  );
}
