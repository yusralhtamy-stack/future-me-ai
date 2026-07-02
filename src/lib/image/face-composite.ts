/**
 * Face-preserving composite — "Inverted + Face-Oval" approach.
 *
 * Architecture:
 *   Layer 1 (base):    career image  — provides the outfit + background everywhere
 *   Layer 2 (middle):  original face — overlaid in upper oval, fades at neck
 *   Layer 3 (top):     career image  — re-overlaid in the LOWER portion only,
 *                                      so the career outfit cleanly covers the
 *                                      original body/clothes below the face
 *
 * This way the original face is NEVER resized or distorted. It simply shows
 * through the top-center oval while the career backdrop fills everything else.
 */
import sharp, { type Stats as SharpStats } from "sharp";

export async function compositeFaceOntoCareerImage(
  originalBase64: string,
  careerBase64: string,
  outputSize = 768
): Promise<string> {
  const S = outputSize;

  // ── 1. Resize both to S×S (original: crop from top so face stays at top) ─
  const [orig, career] = await Promise.all([
    sharp(Buffer.from(originalBase64, "base64"))
      .resize(S, S, { fit: "cover", position: "top" })
      .png()
      .toBuffer(),
    sharp(Buffer.from(careerBase64, "base64"))
      .resize(S, S, { fit: "cover", position: "top" })
      .png()
      .toBuffer(),
  ]);

  // ── 2. Brightness-match original face to career image ─────────────────────
  const [careerStats, origStats] = await Promise.all([
    sharp(career).stats(),
    sharp(orig).stats(),
  ]);
  const lum = (s: SharpStats) =>
    s.channels.slice(0, 3).reduce((a: number, c: { mean: number }) => a + c.mean, 0) / 3;
  const brightnessRatio = Math.min(1.4, Math.max(0.75, lum(careerStats) / (lum(origStats) + 1)));

  const origBright = await sharp(orig)
    .modulate({ brightness: brightnessRatio })
    .png()
    .toBuffer();

  // ── 3. Face oval mask (applied to original) ───────────────────────────────
  // Shape: narrow rect at very top (just crown/hair) + wider oval for the face.
  // The gradient makes it fade at the chin/neck level.
  // Heavy blur (6% of S ≈ 46px) gives soft, seamless edges.
  const stopFull = Math.round(S * 0.40); // opaque until here
  const stopZero = Math.round(S * 0.60); // transparent from here
  const blur      = Math.round(S * 0.060);

  const faceMaskSvg = Buffer.from(`\
<svg width="${S}" height="${S}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="${S}" gradientUnits="userSpaceOnUse">
      <stop offset="0"           stop-color="white" stop-opacity="1"/>
      <stop offset="${stopFull}" stop-color="white" stop-opacity="1"/>
      <stop offset="${stopZero}" stop-color="white" stop-opacity="0"/>
      <stop offset="${S}"        stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <filter id="f" x="-10%" y="-5%" width="120%" height="115%">
      <feGaussianBlur stdDeviation="${blur}"/>
    </filter>
  </defs>
  <g filter="url(#f)">
    <!-- Narrow rect at crown (avoids original background bleeding at corners) -->
    <rect x="${Math.round(S*0.15)}" y="0"
          width="${Math.round(S*0.70)}" height="${Math.round(S*0.18)}"
          fill="url(#g)"/>
    <!-- Wide oval for main face area -->
    <ellipse cx="${Math.round(S*0.50)}" cy="${Math.round(S*0.28)}"
             rx="${Math.round(S*0.36)}" ry="${Math.round(S*0.42)}"
             fill="url(#g)"/>
  </g>
</svg>`);

  // ── 4. Career lower-half mask (re-overlays outfit below face) ─────────────
  // Transparent at top (show original face), opaque at bottom (career outfit).
  const careerMaskSvg = Buffer.from(`\
<svg width="${S}" height="${S}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="${S}" gradientUnits="userSpaceOnUse">
      <stop offset="0"           stop-color="white" stop-opacity="0"/>
      <stop offset="${stopFull}" stop-color="white" stop-opacity="0"/>
      <stop offset="${stopZero}" stop-color="white" stop-opacity="1"/>
      <stop offset="${S}"        stop-color="white" stop-opacity="1"/>
    </linearGradient>
    <filter id="f"><feGaussianBlur stdDeviation="${blur}"/></filter>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#g)" filter="url(#f)"/>
</svg>`);

  // ── 5. Render both masks ───────────────────────────────────────────────────
  const [faceMaskPng, careerMaskPng] = await Promise.all([
    sharp(faceMaskSvg,   { density: 96 }).resize(S, S).png().toBuffer(),
    sharp(careerMaskSvg, { density: 96 }).resize(S, S).png().toBuffer(),
  ]);

  // ── 6. Apply masks ─────────────────────────────────────────────────────────
  const [origFaceLayer, careerOutfitLayer] = await Promise.all([
    // Original: only the upper face area visible
    sharp(origBright)
      .composite([{ input: faceMaskPng, blend: "dest-in" }])
      .png()
      .toBuffer(),
    // Career: only the lower outfit+background visible
    sharp(career)
      .composite([{ input: careerMaskPng, blend: "dest-in" }])
      .png()
      .toBuffer(),
  ]);

  // ── 7. Composite: career base → original face → career outfit on top ───────
  const final = await sharp(career)             // base: full career image (background)
    .composite([
      { input: origFaceLayer,    blend: "over" }, // middle: original face (oval)
      { input: careerOutfitLayer, blend: "over" }, // top: career outfit (lower half)
    ])
    .jpeg({ quality: 93 })
    .toBuffer();

  return final.toString("base64");
}
