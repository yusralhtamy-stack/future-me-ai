import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getAIProvider } from "@/lib/ai/providers";
import { buildCareerPrompt, buildCareerBackgroundPrompt, buildNegativePrompt } from "@/lib/ai/prompt-builder";
import { removeBackground, compositeChildOnBackground } from "@/lib/image/remove-background";
import { uploadOriginalImage, uploadGeneratedImage } from "@/lib/storage";
import { createGeneratedImage, updateGeneratedImage } from "@/lib/db/queries/images";
import { getCareerById } from "@/lib/db/queries/careers";
import { getUserByClerkId } from "@/lib/db/queries/users";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { uploadSchema } from "@/lib/validators/upload";
import { CAREERS } from "@/config/careers";
import sharp from "sharp";

// fal.ai generation can take up to 60s; allow 5 minutes on Vercel Pro
export const maxDuration = 300;

const MAX_RETRIES = 3;
const isSupabaseConfigured = () =>
  !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function checkQuality(base64: string): Promise<boolean> {
  try {
    const buf = Buffer.from(base64, "base64");
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height) return false;
    const stats = await sharp(buf).stats();
    const brightness = stats.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;
    if (brightness > 248 || brightness < 8) return false;
    const topStats = await sharp(buf)
      .extract({ left: 0, top: 0, width: meta.width, height: Math.round(meta.height * 0.5) })
      .stats();
    return topStats.channels.slice(0, 3).reduce((a, c) => a + c.stdev, 0) / 3 > 8;
  } catch { return true; }
}

async function sharpUpscale(base64: string): Promise<string> {
  const buf = Buffer.from(base64, "base64");
  const meta = await sharp(buf).metadata();
  const w = Math.min(2048, (meta.width  ?? 768)  * 2);
  const h = Math.min(2048, (meta.height ?? 1024) * 2);
  return sharp(buf)
    .resize(w, h, { kernel: "lanczos3" })
    .sharpen({ sigma: 0.5 })
    .jpeg({ quality: 95 })
    .toBuffer()
    .then((b) => b.toString("base64"));
}

export async function POST(req: NextRequest) {
  try {
    // ── Auth ────────────────────────────────────────────────────────────────
    let clerkUserId: string | null = null;
    try { const { userId } = await auth(); clerkUserId = userId; } catch {}

    if (isSupabaseConfigured()) {
      const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
      const rl = await checkRateLimit(clerkUserId ?? ip);
      if (!rl.allowed) {
        return NextResponse.json({ error: "Rate limit exceeded. Please try again later.", resetAt: rl.resetAt }, { status: 429 });
      }
    }

    // ── Parse ───────────────────────────────────────────────────────────────
    const body = await req.json();
    const parsed = uploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
    }
    const { imageBase64, preprocessedBase64, careerId, locale, sessionId, childName, shouldEnhanceFace } = parsed.data;
    const referenceBase64 = preprocessedBase64 ?? imageBase64;

    // ── Career lookup ────────────────────────────────────────────────────────
    let career = null;
    if (isSupabaseConfigured()) { try { career = await getCareerById(careerId); } catch {} }
    if (!career) {
      const s = CAREERS.find((c) => c.slug === careerId);
      if (s) career = { id: s.slug, ...s, isActive: true, createdAt: new Date().toISOString() };
    }
    if (!career) return NextResponse.json({ error: "Career not found" }, { status: 404 });

    // ── Upload original ──────────────────────────────────────────────────────
    let originalImageUrl = `data:image/jpeg;base64,${imageBase64.slice(0, 10)}`;
    if (isSupabaseConfigured()) {
      try {
        let uid: string | null = null;
        if (clerkUserId) { const u = await getUserByClerkId(clerkUserId); uid = u?.id ?? null; }
        const up = await uploadOriginalImage(imageBase64, uid);
        if (up) originalImageUrl = up;
      } catch (e) { console.error("Upload original failed:", e); }
    }

    // ── Select provider + build prompt ───────────────────────────────────────
    const aiProvider = getAIProvider();
    const childContext = childName ? `Child's name: ${childName}` : undefined;

    // T2I providers (HuggingFace, Pollinations) generate a background-only scene.
    // The uploaded child is composited on top via RMBG-1.4 background removal.
    // I2I providers (fal.ai FLUX Kontext) edit the image with identity preservation — use instruction prompt.
    const prompt = aiProvider.isTextToImage
      ? buildCareerBackgroundPrompt(career)
      : buildCareerPrompt(career, childContext);

    const negativePrompt = buildNegativePrompt();
    console.log(`[generate] provider=${aiProvider.name} isT2I=${aiProvider.isTextToImage ?? false} career=${careerId}`);

    // ── DB record ────────────────────────────────────────────────────────────
    let dbImageId: string | null = null;
    if (isSupabaseConfigured()) {
      try {
        const rec = await createGeneratedImage({ userId: null, sessionId, careerId: career.id, originalImageUrl, prompt, childName });
        if (rec) { dbImageId = rec.id; await updateGeneratedImage(rec.id, { status: "processing" }); }
      } catch (e) { console.error("DB record creation failed:", e); }
    }

    // ── Generate with retry ──────────────────────────────────────────────────
    let generatedBase64: string | null = null;
    let lastError: string | null = null;
    let resultMeta = { provider: "", model: "", generationTime: 0, preservesIdentity: false };

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      const result = await aiProvider.generateImage({
        prompt, negativePrompt,
        referenceImageBase64: referenceBase64,
        quality: "hd", style: "vivid",
        shouldEnhanceFace: shouldEnhanceFace ?? false,
      });

      if (!result.success || (!result.imageUrl && !result.imageBase64)) {
        lastError = result.error ?? "AI generation failed";
        console.warn(`[generate] attempt ${attempt} failed: ${lastError}`);
        continue;
      }

      resultMeta = {
        provider: result.provider,
        model: result.model,
        generationTime: result.generationTime,
        preservesIdentity: result.preservesIdentity ?? false,
      };
      console.log(`[generate] attempt ${attempt} ok — provider=${result.provider} preserves=${result.preservesIdentity ?? false}`);

      let candidate = result.imageBase64 ?? null;
      if (!candidate && result.imageUrl) {
        try { candidate = Buffer.from(await (await fetch(result.imageUrl)).arrayBuffer()).toString("base64"); } catch {}
      }
      if (!candidate) { lastError = "Failed to retrieve generated image"; continue; }

      const ok = await checkQuality(candidate);
      if (ok || attempt === MAX_RETRIES) { generatedBase64 = candidate; break; }
      console.log(`[generate] attempt ${attempt} failed quality check, retrying…`);
    }

    if (!generatedBase64) {
      if (dbImageId) await updateGeneratedImage(dbImageId, { status: "failed", errorMessage: lastError ?? "Generation failed" }).catch(() => {});
      return NextResponse.json({ error: lastError ?? "AI generation failed after retries" }, { status: 500 });
    }

    // ── Composite uploaded child onto career background (T2I path only) ──────
    // 1. Remove background from the uploaded photo (HF RMBG-1.4 model)
    // 2. Adapt child brightness to match the background scene
    // 3. Add ground shadow and composite onto the career background
    // I2I providers (fal.ai FLUX Kontext) already handle identity — skip.
    if (aiProvider.isTextToImage && !resultMeta.preservesIdentity) {
      const t0 = Date.now();
      try {
        const transparentChild = await removeBackground(imageBase64);
        generatedBase64 = await compositeChildOnBackground(transparentChild, generatedBase64);
        console.log(`[generate] composite done in ${Date.now() - t0}ms`);
      } catch (err) {
        // If background removal fails, keep the raw career background — do NOT face-blend
        console.warn("[generate] Background removal/composite failed, using raw background:", err);
      }
    }

    // ── Upscale ──────────────────────────────────────────────────────────────
    try { generatedBase64 = await sharpUpscale(generatedBase64); } catch {}

    // ── Persist ─────────────────────────────────────────────────────────────
    let generatedImageUrl = `data:image/jpeg;base64,${generatedBase64}`;
    if (isSupabaseConfigured()) {
      try {
        const up = await uploadGeneratedImage(generatedBase64, null, false);
        if (up) generatedImageUrl = up;
      } catch (e) { console.error("Upload generated failed:", e); }
    }

    if (dbImageId) {
      await updateGeneratedImage(dbImageId, {
        status: "completed",
        generatedImageUrl,
        metadata: { provider: resultMeta.provider, model: resultMeta.model, locale },
      }).catch(() => {});
    }

    return NextResponse.json({
      image: {
        id: dbImageId ?? `local_${Date.now()}`,
        userId: null, sessionId,
        careerId: career.id,
        originalImageUrl,
        generatedImageUrl,
        prompt,
        status: "completed",
        childName: childName ?? null,
        metadata: { provider: resultMeta.provider, model: resultMeta.model },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        career,
      },
    });
  } catch (err) {
    console.error("Generate API error:", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
