import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getAIProvider } from "@/lib/ai/providers";
import { upscaleWithRealESRGAN } from "@/lib/ai/providers/falai";
import { buildCareerPrompt, buildCareerPromptFallback, buildNegativePrompt } from "@/lib/ai/prompt-builder";
import { uploadOriginalImage, uploadGeneratedImage } from "@/lib/storage";
import { createGeneratedImage, updateGeneratedImage } from "@/lib/db/queries/images";
import { getCareerById } from "@/lib/db/queries/careers";
import { getUserByClerkId } from "@/lib/db/queries/users";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { uploadSchema } from "@/lib/validators/upload";
import { CAREERS } from "@/config/careers";
import { compositeFaceOntoCareerImage } from "@/lib/image/face-composite";
import sharp from "sharp";

// fal.ai generation takes 15-60s; allow up to 5 minutes on Vercel Pro
export const maxDuration = 300;

const MAX_RETRIES = 3;

const isSupabaseConfigured = () =>
  !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const hasFalKey = () => !!(process.env.FAL_KEY || process.env.FAL_API_KEY);

function isSkinPixel(r: number, g: number, b: number): boolean {
  const Y  =  0.299 * r + 0.587 * g + 0.114 * b;
  const Cb = 128 - 0.16874 * r - 0.33126 * g + 0.5 * b;
  const Cr = 128 + 0.5 * r - 0.41869 * g - 0.08131 * b;
  return Y > 60 && Cb >= 77 && Cb <= 127 && Cr >= 133 && Cr <= 173;
}

async function checkGeneratedImageQuality(base64: string): Promise<boolean> {
  try {
    const buf = Buffer.from(base64, "base64");
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height) return false;

    const stats = await sharp(buf).stats();
    const brightness = stats.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;
    if (brightness > 248 || brightness < 10) return false;

    const faceRegionH = Math.round(meta.height * 0.45);
    const faceStats = await sharp(buf)
      .extract({ left: 0, top: 0, width: meta.width, height: faceRegionH })
      .stats();
    const faceStdev = faceStats.channels.slice(0, 3).reduce((a, c) => a + c.stdev, 0) / 3;
    return faceStdev > 8;
  } catch {
    return true;
  }
}

/**
 * Checks that the generated image has skin pixels in the expected face region
 * (top 40%). If very few skin pixels are found, the face was likely missing
 * or severely distorted — worth a retry.
 */
async function hasFaceInOutput(base64: string): Promise<boolean> {
  try {
    const buf = Buffer.from(base64, "base64");
    const SIZE = 128;
    const { data, info } = await sharp(buf)
      .resize(SIZE, SIZE, { fit: "cover", position: "top" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const px = new Uint8Array(data);
    const maxY = Math.floor(SIZE * 0.45);
    let skinCount = 0;
    for (let y = 0; y < maxY; y++) {
      for (let x = 0; x < SIZE; x++) {
        const i = (y * SIZE + x) * info.channels;
        if (isSkinPixel(px[i], px[i + 1], px[i + 2])) skinCount++;
      }
    }
    // Face region should have at least 3% skin pixels
    return skinCount > SIZE * maxY * 0.03;
  } catch {
    return true;
  }
}

/**
 * Simple 2× Lanczos upscale with sharp — used when fal.ai key is not available.
 */
async function sharpUpscale(base64: string): Promise<string> {
  const buf = Buffer.from(base64, "base64");
  const meta = await sharp(buf).metadata();
  const w = (meta.width  ?? 512) * 2;
  const h = (meta.height ?? 512) * 2;
  const upscaled = await sharp(buf)
    .resize(w, h, { kernel: "lanczos3" })
    .sharpen({ sigma: 0.5 })
    .jpeg({ quality: 95 })
    .toBuffer();
  return upscaled.toString("base64");
}

export async function POST(req: NextRequest) {
  try {
    let clerkUserId: string | null = null;
    try {
      const { userId } = await auth();
      clerkUserId = userId;
    } catch {
      // Clerk not configured — treat request as anonymous
    }

    if (isSupabaseConfigured()) {
      const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
      const identifier = clerkUserId ?? ip;
      const rateCheck = await checkRateLimit(identifier);
      if (!rateCheck.allowed) {
        return NextResponse.json(
          { error: "Rate limit exceeded. Please try again later.", resetAt: rateCheck.resetAt },
          { status: 429 }
        );
      }
    }

    const body = await req.json();
    const parsed = uploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
    }

    const { imageBase64, preprocessedBase64, careerId, locale, sessionId, childName, shouldEnhanceFace } = parsed.data;

    // Prefer the server-preprocessed image (face-detected crop + enhanced)
    const referenceBase64 = preprocessedBase64 ?? imageBase64;

    // ── Career lookup ─────────────────────────────────────────────────────────
    let career = null;
    if (isSupabaseConfigured()) {
      try { career = await getCareerById(careerId); } catch {}
    }
    if (!career) {
      const staticCareer = CAREERS.find((c) => c.slug === careerId);
      if (staticCareer) {
        career = { id: staticCareer.slug, ...staticCareer, isActive: true, createdAt: new Date().toISOString() };
      }
    }
    if (!career) {
      return NextResponse.json({ error: "Career not found" }, { status: 404 });
    }

    // ── Upload original image ─────────────────────────────────────────────────
    let originalImageUrl = `data:image/jpeg;base64,${imageBase64.slice(0, 10)}`;
    if (isSupabaseConfigured()) {
      try {
        let userId: string | null = null;
        if (clerkUserId) {
          const user = await getUserByClerkId(clerkUserId);
          userId = user?.id ?? null;
        }
        const uploaded = await uploadOriginalImage(imageBase64, userId);
        if (uploaded) originalImageUrl = uploaded;
      } catch (err) {
        console.error("Upload original failed:", err);
      }
    }

    // ── Build prompt ──────────────────────────────────────────────────────────
    const aiProvider = getAIProvider();
    const childContext = childName ? `Child's name: ${childName}` : undefined;

    // Identity-preserving models need a clean scene prompt; text-only models
    // get the explicit face-description version as a best-effort aid.
    const prompt = aiProvider.name === "falai"
      ? buildCareerPrompt(career, childContext)
      : buildCareerPromptFallback(career, childContext);

    const negativePrompt = buildNegativePrompt();

    // ── DB record ─────────────────────────────────────────────────────────────
    let dbImageId: string | null = null;
    if (isSupabaseConfigured()) {
      try {
        const dbImage = await createGeneratedImage({
          userId: null,
          sessionId,
          careerId: career.id,
          originalImageUrl,
          prompt,
          childName,
        });
        if (dbImage) {
          dbImageId = dbImage.id;
          await updateGeneratedImage(dbImage.id, { status: "processing" });
        }
      } catch (err) {
        console.error("DB record creation failed:", err);
      }
    }

    // ── Generation with retry ─────────────────────────────────────────────────
    let generatedBase64: string | null = null;
    let lastError: string | null = null;
    let resultMeta = {
      provider: "",
      model: "",
      generationTime: 0,
      preservesIdentity: false,
    };

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      const result = await aiProvider.generateImage({
        prompt,
        negativePrompt,
        referenceImageBase64: referenceBase64,
        quality: "hd",
        style: "vivid",
        shouldEnhanceFace: shouldEnhanceFace ?? false,
      });

      if (!result.success || (!result.imageUrl && !result.imageBase64)) {
        lastError = result.error ?? "AI generation failed";
        continue;
      }

      resultMeta = {
        provider: result.provider,
        model: result.model,
        generationTime: result.generationTime,
        preservesIdentity: result.preservesIdentity ?? false,
      };

      let candidateBase64 = result.imageBase64 ?? null;
      if (!candidateBase64 && result.imageUrl) {
        try {
          const imgRes = await fetch(result.imageUrl);
          candidateBase64 = Buffer.from(await imgRes.arrayBuffer()).toString("base64");
        } catch {
          candidateBase64 = null;
        }
      }

      if (!candidateBase64) { lastError = "Failed to retrieve generated image"; continue; }

      const qualityOk = await checkGeneratedImageQuality(candidateBase64);
      const facePresent = await hasFaceInOutput(candidateBase64);
      if ((qualityOk && facePresent) || attempt === MAX_RETRIES) {
        generatedBase64 = candidateBase64;
        break;
      }

      console.log(`Generation attempt ${attempt} failed quality/face check (quality=${qualityOk}, face=${facePresent}), retrying…`);
    }

    if (!generatedBase64) {
      if (dbImageId) {
        await updateGeneratedImage(dbImageId, {
          status: "failed",
          errorMessage: lastError ?? "Generation failed",
        }).catch(() => {});
      }
      return NextResponse.json({ error: lastError ?? "AI generation failed after retries" }, { status: 500 });
    }

    // ── Face composite ────────────────────────────────────────────────────────
    // Skip when the provider injects identity via face embeddings (fal.ai models).
    // For text-only models, overlay the original face as a best-effort correction.
    let finalBase64 = generatedBase64;
    if (!resultMeta.preservesIdentity) {
      try {
        finalBase64 = await compositeFaceOntoCareerImage(referenceBase64, generatedBase64);
      } catch (err) {
        console.error("Face composite failed, using raw AI output:", err);
      }
    }

    // ── Upscaling ─────────────────────────────────────────────────────────────
    // Real-ESRGAN (2×, face-enhance) when fal.ai key is present;
    // otherwise Lanczos 2× via sharp (free, no API cost).
    try {
      finalBase64 = hasFalKey()
        ? await upscaleWithRealESRGAN(finalBase64)
        : await sharpUpscale(finalBase64);
    } catch (err) {
      console.warn("Upscaling failed, using pre-upscale image:", err);
    }

    // ── Upload & persist ──────────────────────────────────────────────────────
    let generatedImageUrl = `data:image/jpeg;base64,${finalBase64}`;
    if (isSupabaseConfigured() && finalBase64) {
      try {
        const uploaded = await uploadGeneratedImage(finalBase64, null, false);
        if (uploaded) generatedImageUrl = uploaded;
      } catch (err) {
        console.error("Upload generated failed:", err);
      }
    }

    if (dbImageId) {
      await updateGeneratedImage(dbImageId, {
        status: "completed",
        generatedImageUrl,
        metadata: { ...resultMeta, locale },
      }).catch(() => {});
    }

    return NextResponse.json({
      image: {
        id: dbImageId ?? `local_${Date.now()}`,
        userId: null,
        sessionId,
        careerId: career.id,
        originalImageUrl,
        generatedImageUrl,
        prompt,
        status: "completed",
        childName: childName ?? null,
        metadata: {
          provider: resultMeta.provider,
          model: resultMeta.model,
          preservesIdentity: resultMeta.preservesIdentity,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        career,
      },
    });
  } catch (err) {
    console.error("Generate API error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
