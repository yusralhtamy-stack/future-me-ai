import sharp from "sharp";

const RMBG_URL = "https://router.huggingface.co/hf-inference/models/briaai/RMBG-1.4";

/**
 * Removes the background from an image using HuggingFace RMBG-1.4.
 * Returns a transparent PNG (base64) with alpha values hardened (no ghosting).
 */
export async function removeBackground(base64: string): Promise<string> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) throw new Error("HUGGINGFACE_API_KEY not set");

  const inputBuf = await sharp(Buffer.from(base64, "base64"))
    .resize(1024, 1024, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();

  const inputMeta = await sharp(inputBuf).metadata();
  const iW = inputMeta.width ?? 1024;
  const iH = inputMeta.height ?? 1024;

  const res = await fetch(RMBG_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "image/png",
      "x-wait-for-model": "true",
    },
    body: new Uint8Array(inputBuf),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    throw new Error(`RMBG-1.4 ${res.status}: ${await res.text().catch(() => res.statusText)}`);
  }

  const resultBuf = Buffer.from(await res.arrayBuffer());
  const resultMeta = await sharp(resultBuf).metadata();

  // Get original pixels (RGBA)
  const { data: origData } = await sharp(inputBuf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let maskChannel: Uint8Array;

  if (resultMeta.channels === 4) {
    // Model returned RGBA — extract alpha channel as the mask
    const { data: rgbaData } = await sharp(resultBuf).raw().toBuffer({ resolveWithObject: true });
    const px = new Uint8Array(rgbaData);
    maskChannel = new Uint8Array(iW * iH);
    for (let i = 0; i < iW * iH; i++) maskChannel[i] = px[i * 4 + 3];
  } else {
    // Model returned grayscale mask
    const { data } = await sharp(resultBuf)
      .resize(iW, iH)
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    maskChannel = new Uint8Array(data);
  }

  // Harden the mask: threshold + boost so there's no ghosting
  // Values < 40 → fully transparent; values > 180 → fully opaque; in-between → boosted
  const rgba = Buffer.alloc(iW * iH * 4);
  for (let i = 0; i < iW * iH; i++) {
    rgba[i * 4]     = origData[i * 4];
    rgba[i * 4 + 1] = origData[i * 4 + 1];
    rgba[i * 4 + 2] = origData[i * 4 + 2];
    const m = maskChannel[i];
    rgba[i * 4 + 3] = m < 40 ? 0 : m > 180 ? 255 : Math.min(255, Math.round(m * 1.6));
  }

  return sharp(rgba, { raw: { width: iW, height: iH, channels: 4 } })
    .png()
    .toBuffer()
    .then((b) => b.toString("base64"));
}

/**
 * Places the background-removed child (transparent PNG) onto the career background.
 * Trims transparent border, scales child to fit portrait frame, centers in the scene.
 */
export async function compositeChildOnBackground(
  transparentChildBase64: string,
  backgroundBase64: string,
): Promise<string> {
  const BG_W = 768;
  const BG_H = 1024;

  const bgBuf = await sharp(Buffer.from(backgroundBase64, "base64"))
    .resize(BG_W, BG_H, { fit: "fill" })
    .png()
    .toBuffer();

  // Trim transparent border to get tight bounding box around the person
  const rawChild = Buffer.from(transparentChildBase64, "base64");
  let childBuf: Buffer;
  try {
    childBuf = await sharp(rawChild).trim({ threshold: 15 }).png().toBuffer();
  } catch {
    childBuf = rawChild;
  }

  const childMeta = await sharp(childBuf).metadata();
  const cW = childMeta.width ?? BG_W;
  const cH = childMeta.height ?? BG_H;

  // Scale to fit: max 78% of bg height, max 85% of bg width
  const scaleF = Math.min((BG_H * 0.78) / cH, (BG_W * 0.85) / cW);
  const tW = Math.max(1, Math.round(cW * scaleF));
  const tH = Math.max(1, Math.round(cH * scaleF));

  const resizedChild = await sharp(childBuf)
    .resize(tW, tH, { kernel: "lanczos3" })
    .ensureAlpha()
    .png()
    .toBuffer();

  // Center horizontally; position so child is in the lower 60% of the background
  const left = Math.max(0, Math.round((BG_W - tW) / 2));
  const top  = Math.max(0, Math.round((BG_H - tH) * 0.55));

  const result = await sharp(bgBuf)
    .composite([{ input: resizedChild, left, top, blend: "over" }])
    .jpeg({ quality: 93 })
    .toBuffer();

  return result.toString("base64");
}
