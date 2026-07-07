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

  // Harden the mask: threshold + boost so there's no ghosting.
  // Values < 40 → fully transparent; values > 180 → fully opaque; in-between → boosted.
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
 * Trims transparent border, scales to fit portrait frame, adapts child brightness
 * to match the background lighting, adds a soft ground shadow, then composites.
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
    childBuf = await sharp(rawChild).trim({ threshold: 20 }).png().toBuffer();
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

  // Center horizontally; position so child stands in the lower portion of the frame
  const left = Math.max(0, Math.round((BG_W - tW) / 2));
  const top  = Math.max(0, Math.round((BG_H - tH) * 0.55));

  // ── Color/brightness adaptation ───────────────────────────────────────────
  // Sample background brightness in the zone where the child will be placed,
  // then adjust the child's brightness to match the scene lighting.
  const zoneLeft = Math.min(left, BG_W - 10);
  const zoneTop  = Math.min(top, BG_H - 10);
  const zoneW    = Math.max(1, Math.min(tW, BG_W - zoneLeft));
  const zoneH    = Math.max(1, Math.min(tH, BG_H - zoneTop));

  const bgZoneStats = await sharp(bgBuf)
    .extract({ left: zoneLeft, top: zoneTop, width: zoneW, height: zoneH })
    .stats();
  const bgBrightness = bgZoneStats.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;

  const childStats = await sharp(resizedChild).stats();
  const childBrightness = childStats.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;

  const bRatio = Math.max(0.85, Math.min(1.25, bgBrightness / Math.max(childBrightness, 1)));

  // Only apply modulation if the difference is meaningful (>5%)
  const adaptedChild = Math.abs(bRatio - 1.0) > 0.05
    ? await sharp(resizedChild).modulate({ brightness: bRatio }).png().toBuffer()
    : resizedChild;

  // ── Drop shadow at feet ────────────────────────────────────────────────────
  // Elliptical shadow painted on the background just before the child layer.
  const shadowW = Math.round(tW * 0.60);
  const shadowH = Math.round(tW * 0.055);
  const shadowCx = Math.round(tW / 2);
  const shadowCy = tH - Math.round(shadowH / 2);
  const shadowSvg = Buffer.from(
    `<svg width="${tW}" height="${tH}" xmlns="http://www.w3.org/2000/svg">` +
    `<defs>` +
    `<radialGradient id="sg" cx="50%" cy="50%" r="50%">` +
    `<stop offset="0%" stop-color="#000000" stop-opacity="0.38"/>` +
    `<stop offset="100%" stop-color="#000000" stop-opacity="0"/>` +
    `</radialGradient>` +
    `</defs>` +
    `<ellipse cx="${shadowCx}" cy="${shadowCy}" rx="${Math.round(shadowW / 2)}" ry="${shadowH}" fill="url(#sg)"/>` +
    `</svg>`
  );

  const shadowLayer = await sharp(shadowSvg, { density: 96 })
    .resize(tW, tH)
    .png()
    .toBuffer();

  // ── Composite: background → shadow → child ────────────────────────────────
  const result = await sharp(bgBuf)
    .composite([
      { input: shadowLayer, left, top, blend: "over" },
      { input: adaptedChild, left, top, blend: "over" },
    ])
    .jpeg({ quality: 93 })
    .toBuffer();

  return result.toString("base64");
}
