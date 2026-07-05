import sharp from "sharp";

function isSkinPixel(r: number, g: number, b: number): boolean {
  const Y  =  0.299 * r + 0.587 * g + 0.114 * b;
  const Cb = 128 - 0.16874 * r - 0.33126 * g + 0.5 * b;
  const Cr = 128 + 0.5 * r - 0.41869 * g - 0.08131 * b;
  return Y > 60 && Cb >= 77 && Cb <= 127 && Cr >= 133 && Cr <= 173;
}

interface FaceRegion {
  cx: number;
  cy: number;
  r: number;
  detected: boolean;
}

async function detectFaceRegion(buffer: Buffer, S: number): Promise<FaceRegion> {
  const D = 200;
  const { data, info } = await sharp(buffer)
    .resize(D, D, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = new Uint8Array(data);
  const ch = info.channels;

  // Search only the center 70% × top 42% — that's where portrait faces live.
  // Narrower window avoids picking up hands, arms, or body skin below the neck.
  const xStart = Math.floor(D * 0.15);
  const xEnd   = Math.floor(D * 0.85);
  const yEnd   = Math.floor(D * 0.42);

  let sumX = 0, sumY = 0, count = 0;

  for (let y = 0; y < yEnd; y++) {
    for (let x = xStart; x < xEnd; x++) {
      const idx = (y * D + x) * ch;
      if (isSkinPixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
        sumX += x; sumY += y; count++;
      }
    }
  }

  const scale = S / D;   // = 3.84 when D=200, S=768

  if (count < 40) {
    return { cx: S * 0.50, cy: S * 0.27, r: S * 0.16, detected: false };
  }

  const cx = (sumX / count) * scale;
  const cy = (sumY / count) * scale;

  // Radius via pixel-count area: face ≈ ellipse with area π·r².
  // sqrt(count/π) gives radius in detection pixels; multiply by scale.
  // Clamped to [9%, 20%] of S — a portrait face is never the whole image.
  const approxR = Math.sqrt(count / Math.PI) * scale;
  const r = Math.max(S * 0.09, Math.min(S * 0.20, approxR));

  return { cx, cy, r, detected: true };
}

/**
 * Smart face composite — detects where the face IS in the career image,
 * then places the original face precisely there at the right scale.
 *
 * Steps:
 *   1. Detect face centroid + radius in both images (YCbCr skin detection)
 *   2. Crop the original face+hair region, scale to match career face size
 *   3. Color/brightness match to career image lighting
 *   4. Apply soft elliptical mask → transparent outside face area
 *   5. Composite masked face onto career image at the detected position
 */
export async function compositeFaceOntoCareerImage(
  originalBase64: string,
  careerBase64: string,
  outputSize = 768
): Promise<string> {
  const S = outputSize;

  // ── 1. Resize both images ─────────────────────────────────────────────────
  const [origBuf, careerBuf] = await Promise.all([
    sharp(Buffer.from(originalBase64, "base64"))
      .resize(S, S, { fit: "cover", position: "top" })
      .removeAlpha()
      .png()
      .toBuffer(),
    sharp(Buffer.from(careerBase64, "base64"))
      .resize(S, S, { fit: "cover", position: "top" })
      .removeAlpha()
      .png()
      .toBuffer(),
  ]);

  // ── 2. Detect face regions in both images ─────────────────────────────────
  const [careerFace, origFace] = await Promise.all([
    detectFaceRegion(careerBuf, S),
    detectFaceRegion(origBuf, S),
  ]);

  // ── 3. Crop original face + hair + neck region ────────────────────────────
  const padFactor = 1.25;
  const oCropR = origFace.r * padFactor;
  const oL = Math.max(0, Math.round(origFace.cx - oCropR));
  const oT = Math.max(0, Math.round(origFace.cy - oCropR * 0.95));
  const oR = Math.min(S, Math.round(origFace.cx + oCropR));
  const oB = Math.min(S, Math.round(origFace.cy + oCropR * 1.1));
  const oW = Math.max(4, oR - oL);
  const oH = Math.max(4, oB - oT);

  // ── 4. Scale face patch to match career face size ─────────────────────────
  const cCropR = careerFace.r * padFactor;
  const scaleF = (cCropR * 2) / Math.max(oW, oH);
  const tW = Math.max(4, Math.round(oW * scaleF));
  const tH = Math.max(4, Math.round(oH * scaleF));

  let facePatch = await sharp(origBuf)
    .extract({ left: oL, top: oT, width: oW, height: oH })
    .resize(tW, tH, { kernel: "lanczos3" })
    .png()
    .toBuffer();

  // ── 5. Skin-pixel-only color match to career face lighting ───────────────
  // Comparing skin pixels only (not hair/background) gives accurate tone mapping.
  const cReg = {
    left:   Math.max(0, Math.round(careerFace.cx - careerFace.r * 1.1)),
    top:    Math.max(0, Math.round(careerFace.cy - careerFace.r * 0.9)),
    width:  0,
    height: 0,
  };
  cReg.width  = Math.min(Math.round(careerFace.r * 2.2), S - cReg.left);
  cReg.height = Math.min(Math.round(careerFace.r * 2.2), S - cReg.top);

  async function skinMeans(buf: Buffer, region?: typeof cReg): Promise<[number, number, number]> {
    const src = region ? sharp(buf).extract(region) : sharp(buf);
    const { data, info } = await src.removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const px = new Uint8Array(data);
    let rS = 0, gS = 0, bS = 0, n = 0;
    for (let i = 0; i < px.length; i += info.channels) {
      if (isSkinPixel(px[i], px[i + 1], px[i + 2])) {
        rS += px[i]; gS += px[i + 1]; bS += px[i + 2]; n++;
      }
    }
    if (n < 20) {
      const st = await (region ? sharp(buf).extract(region) : sharp(buf)).stats();
      return [st.channels[0].mean, st.channels[1].mean, st.channels[2].mean];
    }
    return [rS / n, gS / n, bS / n];
  }

  const [careerSkin, patchSkin] = await Promise.all([
    skinMeans(careerBuf, cReg),
    skinMeans(facePatch),
  ]);

  // Cap raised to 2.2 — large differences in white-balance require it
  const adj = (i: number) =>
    Math.min(2.2, Math.max(0.50, careerSkin[i] / (patchSkin[i] + 1)));

  facePatch = await sharp(facePatch)
    .recomb([[adj(0), 0, 0], [0, adj(1), 0], [0, 0, adj(2)]])
    .png()
    .toBuffer();

  // ── 6. Soft elliptical mask same size as face patch ───────────────────────
  // Larger blur (16% vs 11%) hides the seam between face and career background.
  const blurSd = Math.round(tW * 0.16);
  const maskSvg = Buffer.from(
    `<svg width="${tW}" height="${tH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="f" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="${blurSd}"/>
        </filter>
      </defs>
      <ellipse cx="${Math.round(tW / 2)}" cy="${Math.round(tH * 0.46)}"
               rx="${Math.round(tW * 0.41)}" ry="${Math.round(tH * 0.41)}"
               fill="white" filter="url(#f)"/>
    </svg>`
  );

  const maskBuf = await sharp(maskSvg, { density: 96 })
    .resize(tW, tH)
    .png()
    .toBuffer();

  // Applying mask makes face patch transparent outside the ellipse
  const maskedPatch = await sharp(facePatch)
    .composite([{ input: maskBuf, blend: "dest-in" }])
    .png()
    .toBuffer();

  // ── 7. Paste onto career image at the detected face position ──────────────
  const pL = Math.max(0, Math.round(careerFace.cx - tW / 2));
  const pT = Math.max(0, Math.round(careerFace.cy - tH * 0.46));  // face is at 46% height in patch

  const clW = Math.min(tW, S - pL);
  const clH = Math.min(tH, S - pT);
  let finalPatch = maskedPatch;
  if (clW < tW || clH < tH) {
    finalPatch = await sharp(maskedPatch)
      .extract({ left: 0, top: 0, width: Math.max(1, clW), height: Math.max(1, clH) })
      .png()
      .toBuffer();
  }

  const result = await sharp(careerBuf)
    .composite([{ input: finalPatch, left: pL, top: pT, blend: "over" }])
    .jpeg({ quality: 93 })
    .toBuffer();

  return result.toString("base64");
}
