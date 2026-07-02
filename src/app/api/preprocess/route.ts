import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

async function computeBlurScore(buffer: Buffer): Promise<number> {
  // Laplacian variance — higher = sharper
  const { data } = await sharp(buffer)
    .greyscale()
    .resize(256, 256, { fit: "cover" })
    .convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0] })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = new Uint8Array(data);
  let sum = 0, sumSq = 0;
  for (const v of pixels) { sum += v; sumSq += v * v; }
  const mean = sum / pixels.length;
  return sumSq / pixels.length - mean * mean;
}

/**
 * YCbCr-based skin pixel detection — more robust than RGB across all skin tones.
 * Empirical bounds: Cb ∈ [77,127], Cr ∈ [133,173], Y > 60.
 */
function isSkinPixel(r: number, g: number, b: number): boolean {
  const Y  =  0.299 * r + 0.587 * g + 0.114 * b;
  const Cb = 128 - 0.16874 * r - 0.33126 * g + 0.5 * b;
  const Cr = 128 + 0.5 * r - 0.41869 * g - 0.08131 * b;
  return Y > 60 && Cb >= 77 && Cb <= 127 && Cr >= 133 && Cr <= 173;
}

/**
 * Returns the normalized centroid (cx, cy) of skin-colored pixels
 * found in the top 65 % of the image (where the face lives in portraits).
 * Falls back to (0.5, 0.3) when insufficient skin pixels are found.
 */
async function detectFaceCenter(
  buffer: Buffer
): Promise<{ cx: number; cy: number; detected: boolean }> {
  const DETECT_SIZE = 160;
  const { data, info } = await sharp(buffer)
    .resize(DETECT_SIZE, DETECT_SIZE, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = new Uint8Array(data);
  const ch = info.channels;
  let sumX = 0, sumY = 0, count = 0;
  const maxY = Math.floor(info.height * 0.65);

  for (let y = 0; y < maxY; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * ch;
      if (isSkinPixel(pixels[i], pixels[i + 1], pixels[i + 2])) {
        sumX += x; sumY += y; count++;
      }
    }
  }

  if (count < 80) return { cx: 0.5, cy: 0.3, detected: false };
  return {
    cx: sumX / count / info.width,
    cy: sumY / count / info.height,
    detected: true,
  };
}

export async function POST(req: NextRequest) {
  try {
    const { imageBase64 } = (await req.json()) as { imageBase64?: string };
    if (!imageBase64 || imageBase64.length < 100) {
      return NextResponse.json({ success: false, error: "No image provided" }, { status: 400 });
    }

    const buffer = Buffer.from(imageBase64, "base64");
    const meta = await sharp(buffer).metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;

    if (width < 100 || height < 100) {
      return NextResponse.json({
        success: false,
        rejectionReason: "Image is too small. Please upload a higher-quality photo (at least 300×300 px).",
      });
    }

    const stats = await sharp(buffer).stats();
    const brightness = stats.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;

    if (brightness < 25) {
      return NextResponse.json({
        success: false,
        rejectionReason: "Photo is too dark. Please use a well-lit photo with the child's face clearly visible.",
      });
    }
    if (brightness > 245) {
      return NextResponse.json({
        success: false,
        rejectionReason: "Photo is overexposed (too bright). Please use a photo with normal lighting.",
      });
    }

    const blurScore = await computeBlurScore(buffer);
    if (blurScore < 40) {
      return NextResponse.json({
        success: false,
        rejectionReason: "Photo is too blurry. Please upload a sharp, clear photo of the child's face.",
      });
    }

    // ── Face detection via YCbCr skin-tone centroid ───────────────────────────
    const { cx, cy, detected } = await detectFaceCenter(buffer);

    // ── Face-centered crop ────────────────────────────────────────────────────
    // Crop 80 % of width; height = 1.2× crop width (portrait aspect).
    // Position face center at 35 % from the top of the crop (includes forehead).
    const cropW = Math.round(width * 0.80);
    const cropH = Math.round(Math.min(height, cropW * 1.2));
    const left  = Math.max(0, Math.min(width  - cropW, Math.round(cx * width  - cropW / 2)));
    const top   = Math.max(0, Math.min(height - cropH, Math.round(cy * height - cropH * 0.35)));

    const croppedBuffer = await sharp(buffer)
      .extract({
        left,
        top,
        width:  Math.min(cropW, width  - left),
        height: Math.min(cropH, height - top),
      })
      .resize(512, 512, { fit: "cover", position: "top" })
      .toBuffer();

    // ── Enhancement ───────────────────────────────────────────────────────────
    // 1. normalize()  — global histogram stretch (CLAHE approximation)
    // 2. sharpen()    — unsharp mask for edge clarity
    // 3. modulate()   — slight brightness + saturation lift
    const enhancedBuffer = await sharp(croppedBuffer)
      .normalize()
      .sharpen({ sigma: 1.5, m1: 0.5, m2: 4 })
      .modulate({ brightness: 1.06, saturation: 1.1 })
      .jpeg({ quality: 95 })
      .toBuffer();

    const processedBase64 = enhancedBuffer.toString("base64");

    // Small face preview for UI (200×200)
    const previewBuffer = await sharp(enhancedBuffer)
      .resize(200, 200, { fit: "cover" })
      .jpeg({ quality: 80 })
      .toBuffer();
    const facePreviewBase64 = previewBuffer.toString("base64");

    return NextResponse.json({
      success: true,
      processedBase64,
      facePreviewBase64,
      quality: {
        brightness:       Math.round(brightness),
        sharpness:        Math.round(blurScore),
        faceDetected:     detected,
        // Flag for the generate route: run CodeFormer when face is moderately blurry
        shouldEnhanceFace: blurScore < 100,
      },
    });
  } catch (err) {
    console.error("Preprocess error:", err);
    return NextResponse.json({ success: false, error: "Failed to process image" }, { status: 500 });
  }
}
