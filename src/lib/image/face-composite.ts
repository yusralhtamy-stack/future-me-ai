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

  // Search center 70% × top 42% — where portrait faces live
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

  const scale = S / D;

  if (count < 40) {
    return { cx: S * 0.50, cy: S * 0.27, r: S * 0.16, detected: false };
  }

  const cx = (sumX / count) * scale;
  const cy = (sumY / count) * scale;
  const approxR = Math.sqrt(count / Math.PI) * scale;
  const r = Math.max(S * 0.09, Math.min(S * 0.20, approxR));

  return { cx, cy, r, detected: true };
}

/**
 * Composites the child's face from the original photo onto the AI-generated
 * career image. Both images are normalised to S×S first so all coordinate
 * arithmetic stays in one space. Steps:
 *   1. Detect face centroid + radius in both images (YCbCr skin detection)
 *   2. Crop the original face+hair region, scale to match career face size
 *   3. Skin-pixel colour match to career image lighting
 *   4. Flatten patch against career background colour (no dark-halo bleed)
 *   5. Apply soft radial-gradient mask (zero opacity at crop-box edge)
 *   6. Composite masked face onto career image at the detected position
 */
export async function compositeFaceOntoCareerImage(
  originalBase64: string,
  careerBase64: string,
): Promise<string> {
  const S = 768;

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

  const [careerFace, origFace] = await Promise.all([
    detectFaceRegion(careerBuf, S),
    detectFaceRegion(origBuf, S),
  ]);

  // ── Crop original face + hair + neck ────────────────────────────────────
  const padFactor = 1.25;
  const oCropR = origFace.r * padFactor;
  const oL = Math.max(0, Math.round(origFace.cx - oCropR));
  const oT = Math.max(0, Math.round(origFace.cy - oCropR * 0.95));
  const oR = Math.min(S, Math.round(origFace.cx + oCropR));
  const oB = Math.min(S, Math.round(origFace.cy + oCropR * 1.1));
  const oW = Math.max(4, oR - oL);
  const oH = Math.max(4, oB - oT);

  // ── Scale patch to match career face size ────────────────────────────────
  const cCropR = careerFace.r * padFactor;
  const scaleF = (cCropR * 2) / Math.max(oW, oH);
  const tW = Math.max(4, Math.round(oW * scaleF));
  const tH = Math.max(4, Math.round(oH * scaleF));

  let facePatch = await sharp(origBuf)
    .extract({ left: oL, top: oT, width: oW, height: oH })
    .resize(tW, tH, { kernel: "lanczos3" })
    .png()
    .toBuffer();

  // ── Skin-pixel colour match ──────────────────────────────────────────────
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

  const adj = (i: number) =>
    Math.min(2.2, Math.max(0.50, careerSkin[i] / (patchSkin[i] + 1)));

  facePatch = await sharp(facePatch)
    .recomb([[adj(0), 0, 0], [0, adj(1), 0], [0, 0, adj(2)]])
    .png()
    .toBuffer();

  // ── Flatten against career background to prevent dark-halo bleed ─────────
  // Sample the career image's bottom border to get the background colour.
  const borderH = Math.max(2, Math.round(S * 0.04));
  const borderStats = await sharp(careerBuf)
    .extract({ left: 0, top: S - borderH, width: S, height: borderH })
    .stats();
  const bgR = Math.round(borderStats.channels[0].mean);
  const bgG = Math.round(borderStats.channels[1].mean);
  const bgB = Math.round(borderStats.channels[2].mean);

  const flatPatch = await sharp(facePatch)
    .flatten({ background: { r: bgR, g: bgG, b: bgB } })
    .png()
    .toBuffer();

  // ── Radial gradient mask — zero at box edges, guaranteed no seam line ────
  const cx2 = Math.round(tW / 2);
  const cy2 = Math.round(tH * 0.46);
  const maskSvg = Buffer.from(
    `<svg width="${tW}" height="${tH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="g" cx="${cx2}" cy="${cy2}" r="${Math.round(Math.max(tW, tH) * 0.52)}"
                        fx="${cx2}" fy="${cy2}" gradientUnits="userSpaceOnUse">
          <stop offset="50%" stop-color="white" stop-opacity="1"/>
          <stop offset="78%" stop-color="white" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="white" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${tW}" height="${tH}" fill="url(#g)"/>
    </svg>`
  );

  const maskBuf = await sharp(maskSvg, { density: 96 })
    .resize(tW, tH)
    .png()
    .toBuffer();

  const maskedPatch = await sharp(flatPatch)
    .composite([{ input: maskBuf, blend: "dest-in" }])
    .png()
    .toBuffer();

  // ── Paste onto career image ───────────────────────────────────────────────
  const pL = Math.max(0, Math.round(careerFace.cx - tW / 2));
  const pT = Math.max(0, Math.round(careerFace.cy - tH * 0.46));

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
