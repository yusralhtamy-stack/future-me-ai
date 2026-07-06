import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

async function computeBlurScore(buffer: Buffer): Promise<number> {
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

function isSkinPixel(r: number, g: number, b: number): boolean {
  const Y  =  0.299 * r + 0.587 * g + 0.114 * b;
  const Cb = 128 - 0.16874 * r - 0.33126 * g + 0.5 * b;
  const Cr = 128 + 0.5 * r - 0.41869 * g - 0.08131 * b;
  return Y > 60 && Cb >= 77 && Cb <= 127 && Cr >= 133 && Cr <= 173;
}

interface FaceAnalysis {
  cx: number;
  cy: number;
  detected: boolean;
  faceCount: number;
  isOffCenter: boolean;
  warnings: string[];
}

async function analyzeFace(buffer: Buffer): Promise<FaceAnalysis> {
  const D = 160;
  const { data, info } = await sharp(buffer)
    .resize(D, D, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = new Uint8Array(data);
  const ch = info.channels;
  const maxY = Math.floor(D * 0.65);

  // x-axis histogram of skin pixels — used to count distinct face regions
  const xHistogram = new Array<number>(D).fill(0);
  let sumX = 0, sumY = 0, totalSkin = 0;
  let leftSkin = 0, rightSkin = 0;

  for (let y = 0; y < maxY; y++) {
    for (let x = 0; x < D; x++) {
      const i = (y * D + x) * ch;
      if (isSkinPixel(pixels[i], pixels[i + 1], pixels[i + 2])) {
        xHistogram[x]++;
        sumX += x;
        sumY += y;
        totalSkin++;
        if (x < D / 2) leftSkin++; else rightSkin++;
      }
    }
  }

  const warnings: string[] = [];

  if (totalSkin < 80) {
    return { cx: 0.5, cy: 0.3, detected: false, faceCount: 0, isOffCenter: false, warnings };
  }

  const cx = sumX / totalSkin / D;
  const cy = sumY / totalSkin / D;

  // Smooth x-histogram with window=5, then count peaks to detect multiple faces
  const smoothed = xHistogram.map((_, i) => {
    const w = 5;
    let s = 0, n = 0;
    for (let j = Math.max(0, i - w); j <= Math.min(D - 1, i + w); j++) { s += xHistogram[j]; n++; }
    return s / n;
  });

  const peak = Math.max(...smoothed);
  // 0.35 threshold: histogram must drop to 35% of peak to count as a face gap.
  // 0.15 caused false positives — a hair part or ear shadow looks like two faces.
  const valleyThreshold = peak * 0.35;

  let inPeak = false;
  let peakCount = 0;
  for (const v of smoothed) {
    if (!inPeak && v > valleyThreshold) { inPeak = true; peakCount++; }
    else if (inPeak && v < valleyThreshold) { inPeak = false; }
  }
  const faceCount = peakCount >= 2 ? 2 : 1;

  // Side-face: centroid x far from center OR strong asymmetry in left/right skin
  const asymmetry = Math.abs(leftSkin - rightSkin) / (leftSkin + rightSkin);
  const isOffCenter = cx < 0.25 || cx > 0.75 || asymmetry > 0.55;

  if (isOffCenter) {
    warnings.push("Face appears to be off-center or side-facing. For best results, use a front-facing photo.");
  }

  return { cx, cy, detected: true, faceCount, isOffCenter, warnings };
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

    // ── Face analysis ─────────────────────────────────────────────────────────
    const { cx, cy, detected, faceCount, isOffCenter, warnings } = await analyzeFace(buffer);

    if (!detected) {
      return NextResponse.json({
        success: false,
        rejectionReason: "No face detected in the photo. Please upload a clear photo showing the child's face.",
      });
    }

    if (faceCount >= 2) {
      return NextResponse.json({
        success: false,
        rejectionReason: "Multiple faces detected. Please upload a photo with only one child's face.",
      });
    }

    // ── Face-centered crop ────────────────────────────────────────────────────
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
    const enhancedBuffer = await sharp(croppedBuffer)
      .normalize()
      .sharpen({ sigma: 1.5, m1: 0.5, m2: 4 })
      .modulate({ brightness: 1.06, saturation: 1.1 })
      .jpeg({ quality: 95 })
      .toBuffer();

    const processedBase64 = enhancedBuffer.toString("base64");

    const previewBuffer = await sharp(enhancedBuffer)
      .resize(200, 200, { fit: "cover" })
      .jpeg({ quality: 80 })
      .toBuffer();
    const facePreviewBase64 = previewBuffer.toString("base64");

    return NextResponse.json({
      success: true,
      processedBase64,
      facePreviewBase64,
      warnings,
      quality: {
        brightness:        Math.round(brightness),
        sharpness:         Math.round(blurScore),
        faceDetected:      detected,
        faceCount,
        isOffCenter,
        shouldEnhanceFace: blurScore < 100,
      },
    });
  } catch (err) {
    console.error("Preprocess error:", err);
    return NextResponse.json({ success: false, error: "Failed to process image" }, { status: 500 });
  }
}
