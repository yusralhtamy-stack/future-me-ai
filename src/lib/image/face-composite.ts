import sharp from "sharp";

// YCbCr skin pixel detection — works across ethnicities
function isSkinPixel(r: number, g: number, b: number): boolean {
  const Y  =  0.299 * r + 0.587 * g + 0.114 * b;
  const Cb = 128 - 0.16874 * r - 0.33126 * g + 0.5 * b;
  const Cr = 128 + 0.5 * r - 0.41869 * g - 0.08131 * b;
  return Y > 50 && Cb >= 74 && Cb <= 132 && Cr >= 128 && Cr <= 176;
}

interface FaceRegion { cx: number; cy: number; r: number; detected: boolean }

async function detectFace(buf: Buffer, W: number, H: number): Promise<FaceRegion> {
  const D = 200;
  const { data, info } = await sharp(buf)
    .resize(D, D, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const px = new Uint8Array(data);
  const ch = info.channels;
  // Search top 58% of frame, inner 85% width — where portrait faces live
  const xS = Math.floor(D * 0.075);
  const xE = Math.floor(D * 0.925);
  const yE = Math.floor(D * 0.58);

  let sumX = 0, sumY = 0, cnt = 0;
  for (let y = 0; y < yE; y++) {
    for (let x = xS; x < xE; x++) {
      const i = (y * D + x) * ch;
      if (isSkinPixel(px[i], px[i + 1], px[i + 2])) { sumX += x; sumY += y; cnt++; }
    }
  }

  if (cnt < 30) {
    // Fallback: estimate upper-center
    return { cx: W * 0.5, cy: H * 0.22, r: Math.min(W, H) * 0.15, detected: false };
  }

  const sx = W / D, sy = H / D;
  const cx = (sumX / cnt) * sx;
  const cy = (sumY / cnt) * sy;
  const approxR = Math.sqrt(cnt / Math.PI) * Math.max(sx, sy);
  const minR = Math.min(W, H) * 0.08;
  const maxR = Math.min(W, H) * 0.24;
  return { cx, cy, r: Math.max(minR, Math.min(maxR, approxR)), detected: true };
}

/**
 * Composites the uploaded child's face onto the AI-generated career image.
 *
 * Pipeline:
 *   1. Normalise both images to 768×1024 portrait
 *   2. Detect face centroid + radius in both via YCbCr skin detection
 *   3. Extract face+hair+neck region from the original photo
 *   4. Scale to match the generated face size
 *   5. Match brightness (uniform, no colour shift)
 *   6. Build a Gaussian-blurred ellipse mask → smooth, invisible edges
 *   7. Composite masked face onto career image
 */
export async function compositeFaceOntoCareerImage(
  originalBase64: string,
  careerBase64: string,
): Promise<string> {
  const W = 768, H = 1024;

  const [origBuf, careerBuf] = await Promise.all([
    sharp(Buffer.from(originalBase64, "base64"))
      .resize(W, H, { fit: "cover", position: "top" })
      .removeAlpha()
      .jpeg({ quality: 95 })
      .toBuffer(),
    sharp(Buffer.from(careerBase64, "base64"))
      .resize(W, H, { fit: "cover", position: "top" })
      .removeAlpha()
      .jpeg({ quality: 95 })
      .toBuffer(),
  ]);

  const [careerFace, origFace] = await Promise.all([
    detectFace(careerBuf, W, H),
    detectFace(origBuf, W, H),
  ]);

  // ── Crop source face with generous padding (include hair, ears, chin) ─────
  const pad = 1.50;
  const oL  = Math.max(0, Math.round(origFace.cx - origFace.r * pad));
  const oT  = Math.max(0, Math.round(origFace.cy - origFace.r * 1.10)); // more forehead
  const oR  = Math.min(W, Math.round(origFace.cx + origFace.r * pad));
  const oB  = Math.min(H, Math.round(origFace.cy + origFace.r * 1.30)); // more chin/neck
  const oW  = Math.max(4, oR - oL);
  const oH  = Math.max(4, oB - oT);

  // ── Scale patch so it fits the career face area ───────────────────────────
  const cTargetDiam = careerFace.r * pad * 2;
  const scaleF = cTargetDiam / Math.max(oW, oH);
  const tW = Math.max(4, Math.round(oW * scaleF));
  const tH = Math.max(4, Math.round(oH * scaleF));

  let patch = await sharp(origBuf)
    .extract({ left: oL, top: oT, width: oW, height: oH })
    .resize(tW, tH, { kernel: "lanczos3" })
    .jpeg({ quality: 96 })
    .toBuffer();

  // ── Uniform brightness match (no colour shift) ────────────────────────────
  const fR = {
    left:   Math.max(0, Math.round(careerFace.cx - careerFace.r)),
    top:    Math.max(0, Math.round(careerFace.cy - careerFace.r)),
    width:  Math.min(Math.round(careerFace.r * 2), W - Math.max(0, Math.round(careerFace.cx - careerFace.r))),
    height: Math.min(Math.round(careerFace.r * 2), H - Math.max(0, Math.round(careerFace.cy - careerFace.r))),
  };
  if (fR.width < 4) fR.width = 4;
  if (fR.height < 4) fR.height = 4;

  const [cStats, pStats] = await Promise.all([
    sharp(careerBuf).extract(fR).stats(),
    sharp(patch).stats(),
  ]);
  const cB = cStats.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;
  const pB = pStats.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;
  const bAdj = Math.min(1.9, Math.max(0.52, cB / (pB + 1)));
  if (Math.abs(bAdj - 1.0) > 0.08) {
    patch = await sharp(patch).modulate({ brightness: bAdj }).jpeg({ quality: 96 }).toBuffer();
  }

  // ── Gaussian-blurred ellipse mask (smooth, invisible seams) ──────────────
  const cx2 = Math.round(tW / 2);
  const cy2 = Math.round(tH * 0.43);   // face centre slightly above mid-patch
  const rx  = Math.round(tW * 0.43);
  const ry  = Math.round(tH * 0.47);
  const blur = Math.max(8, Math.round(Math.min(tW, tH) * 0.13));

  const maskSvg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${tW}" height="${tH}">
       <rect width="${tW}" height="${tH}" fill="black"/>
       <ellipse cx="${cx2}" cy="${cy2}" rx="${rx}" ry="${ry}" fill="white"/>
     </svg>`
  );

  const maskBuf = await sharp(maskSvg, { density: 96 })
    .resize(tW, tH)
    .blur(blur)
    .png()
    .toBuffer();

  const maskedPatch = await sharp(patch)
    .ensureAlpha()
    .composite([{ input: maskBuf, blend: "dest-in" }])
    .png()
    .toBuffer();

  // ── Paste onto career image ───────────────────────────────────────────────
  let pL = Math.max(0, Math.round(careerFace.cx - tW / 2));
  let pT = Math.max(0, Math.round(careerFace.cy - tH * 0.43));

  let clW = Math.min(tW, W - pL);
  let clH = Math.min(tH, H - pT);
  let finalPatch = maskedPatch;

  if (clW < tW || clH < tH) {
    clW = Math.max(1, clW);
    clH = Math.max(1, clH);
    finalPatch = await sharp(maskedPatch)
      .extract({ left: 0, top: 0, width: clW, height: clH })
      .png()
      .toBuffer();
  }

  return sharp(careerBuf)
    .composite([{ input: finalPatch, left: pL, top: pT, blend: "over" }])
    .jpeg({ quality: 94 })
    .toBuffer()
    .then((b) => b.toString("base64"));
}
