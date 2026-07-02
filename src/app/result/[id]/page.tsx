import { getGeneratedImageById } from "@/lib/db/queries/images";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ResultPageClient } from "./result-client";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const image = await getGeneratedImageById(id);
  if (!image) return { title: "Image not found" };
  return {
    title: `Future ${image.career?.nameEn} — Future Me AI`,
    description: `See this amazing AI transformation into a ${image.career?.nameEn}!`,
    openGraph: {
      images: image.generatedImageUrl ? [{ url: image.generatedImageUrl, width: 1024, height: 1024 }] : [],
    },
  };
}

export default async function ResultPage({ params }: Props) {
  const { id } = await params;
  const image = await getGeneratedImageById(id);
  if (!image || !image.generatedImageUrl) notFound();
  return <ResultPageClient image={image} />;
}
