import { NextRequest, NextResponse } from "next/server";
import { getGeneratedImageById } from "@/lib/db/queries/images";
import { sendGeneratedImageEmail } from "@/lib/email";
import { z } from "zod";

const schema = z.object({
  email: z.string().email(),
  imageId: z.string().uuid(),
  locale: z.enum(["en", "ar"]).default("en"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

    const { email, imageId, locale } = parsed.data;

    const image = await getGeneratedImageById(imageId);
    if (!image?.generatedImageUrl) return NextResponse.json({ error: "Image not found" }, { status: 404 });

    const sent = await sendGeneratedImageEmail({
      to: email,
      career: locale === "ar" ? image.career?.nameAr ?? "" : image.career?.nameEn ?? "",
      imageUrl: image.generatedImageUrl,
      locale,
    });

    if (!sent) return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Email API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
