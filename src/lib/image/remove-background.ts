import sharp from "sharp";

const RMBG_URL = "https://router.huggingface.co/hf-inference/models/briaai/RMBG-1.4";

/**
 * Removes the background from an image using HuggingFace RMBG-1.4.
 * Returns a transparent PNG (base64).
 */
export async function removeBackground(base64: string): Promise<string> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) throw new Error("HUGGINGFACE_API_KEY not set");

  const origBuf = Buffer.from(base64, "base64");
  const meta = await sharp(origBuf).metadata();
  const W = meta.width ?? 1024;
  const H = meta.height ?? 1024;

  const inputBuf = await sharp(origBuf)
    .resize(1024, 1024, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();

  const inputMeta = await sharp(inputBuf).metadata();
  const iW = inputMeta.width ?? W;
  const iH = inputMeta.height ?? H;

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

  // If the model returned an RGBA image, use it directly
  if (resultMeta.channels === 4) {
    return resultBuf.toString("base64");
  }

  // Otherwise treat it as a grayscale mask and apply to original
  const { data: origData } = await sharp(inputBuf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data: maskData } = await sharp(resultBuf)
    .resize(iW, iH)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgba = Buffer.alloc(iW * iH * 4);
  for (let i = 0; i < iW * iH; i++) {
    rgba[i * 4]     = origData[i * 4];
    rgba[i * 4 + 1] = origData[i * 4 + 1];
    rgba[i * 4 + 2] = origData[i * 4 + 2];
    rgba[i * 4 + 3] = maskData[i];
  }

  const out = await sharp(rgba, { raw: { width: iW, height: iH, channels: 4 } })
    .png()
    .toBuffer();

  return out.toString("base64");
}

/**
 * Places the background-removed child (transparent PNG) onto the career background.
 * Scales the child to ~80% of the image height, centers horizontally, aligns to bottom.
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

  const childBuf = Buffer.from(transparentChildBase64, "base64");
  const childMeta = await sharp(childBuf).metadata();
  const cW = childMeta.width ?? BG_W;
  const cH = childMeta.height ?? BG_H;

  // Scale so child fills ~82% of bg height, capped at 88% of bg width
  const scaleF = Math.min((BG_H * 0.82) / cH, (BG_W * 0.88) / cW);
  const tW = Math.max(1, Math.round(cW * scaleF));
  const tH = Math.max(1, Math.round(cH * scaleF));

  const resizedChild = await sharp(childBuf)
    .resize(tW, tH, { kernel: "lanczos3" })
    .ensureAlpha()
    .png()
    .toBuffer();

  // Center horizontally, pin bottom with small margin
  const left = Math.max(0, Math.round((BG_W - tW) / 2));
  const top  = Math.max(0, BG_H - tH - Math.round(BG_H * 0.015));

  const result = await sharp(bgBuf)
    .composite([{ input: resizedChild, left, top, blend: "over" }])
    .jpeg({ quality: 93 })
    .toBuffer();

  return result.toString("base64");
}
