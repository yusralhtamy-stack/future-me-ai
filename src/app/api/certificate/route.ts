import { NextRequest, NextResponse } from "next/server";
import { getGeneratedImageById } from "@/lib/db/queries/images";
import { formatDate } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const locale = (req.nextUrl.searchParams.get("locale") ?? "en") as "en" | "ar";
  const childName = req.nextUrl.searchParams.get("name") ?? "";

  if (!id) return NextResponse.json({ error: "Image ID required" }, { status: 400 });

  const image = await getGeneratedImageById(id);
  if (!image) return NextResponse.json({ error: "Image not found" }, { status: 404 });

  const careerName = locale === "ar" ? image.career?.nameAr ?? "" : image.career?.nameEn ?? "";
  const isRtl = locale === "ar";
  const dateStr = formatDate(image.createdAt, locale);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://futureme.ai";

  const html = `
    <!DOCTYPE html>
    <html lang="${locale}" dir="${isRtl ? "rtl" : "ltr"}">
    <head>
      <meta charset="utf-8">
      <title>${locale === "en" ? "Certificate" : "شهادة"} - Future Me AI</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: ${isRtl ? "'Noto Sans Arabic'," : ""} Georgia, serif; background: #f0f0f0; }
        @media print {
          body { background: white; }
          .no-print { display: none; }
          @page { size: A4 landscape; margin: 0; }
        }
        .cert {
          width: 297mm; height: 210mm;
          margin: 0 auto;
          background: white;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
        }
        .border-outer {
          position: absolute;
          inset: 8px;
          border: 4px solid #7C3AED;
          border-radius: 16px;
          pointer-events: none;
        }
        .border-inner {
          position: absolute;
          inset: 16px;
          border: 1px solid #EC4899;
          border-radius: 12px;
          pointer-events: none;
        }
        .corner { position: absolute; font-size: 32px; }
        .tl { top: 24px; left: 24px; }
        .tr { top: 24px; right: 24px; }
        .bl { bottom: 24px; left: 24px; }
        .br { bottom: 24px; right: 24px; }
        .content { text-align: center; padding: 40px; }
        .header { font-size: 14px; letter-spacing: 4px; text-transform: uppercase; color: #7C3AED; margin-bottom: 8px; }
        .title { font-size: 40px; font-weight: 900; background: linear-gradient(135deg, #7C3AED, #EC4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 16px; }
        .this-certifies { font-size: 16px; color: #666; margin-bottom: 12px; }
        .name { font-size: 36px; font-weight: bold; color: #1a1a2e; border-bottom: 2px solid #7C3AED; padding-bottom: 8px; margin-bottom: 16px; display: inline-block; min-width: 200px; }
        .is-a { font-size: 18px; color: #666; margin-bottom: 8px; }
        .career { font-size: 32px; font-weight: 900; color: ${image.career?.color ?? "#7C3AED"}; margin-bottom: 24px; }
        .career-icon { font-size: 48px; }
        .footer { font-size: 12px; color: #999; margin-top: 24px; }
        .date { font-size: 14px; color: #666; }
        .image-container { margin: 16px auto; }
        .image-container img { width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 4px solid #7C3AED; }
        .print-btn {
          position: fixed;
          bottom: 24px;
          right: 24px;
          background: linear-gradient(135deg, #7C3AED, #EC4899);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 12px;
          font-size: 16px;
          cursor: pointer;
          font-weight: bold;
        }
      </style>
    </head>
    <body>
      <div class="cert">
        <div class="border-outer"></div>
        <div class="border-inner"></div>
        <div class="corner tl">⭐</div>
        <div class="corner tr">⭐</div>
        <div class="corner bl">⭐</div>
        <div class="corner br">⭐</div>

        <div class="content">
          <div class="header">✨ Future Me AI ✨</div>
          <div class="title">${locale === "en" ? "Certificate of Future Achievement" : "شهادة الإنجاز المستقبلي"}</div>

          <div class="image-container">
            <img src="${image.generatedImageUrl}" alt="${careerName}" />
          </div>

          <div class="career-icon">${image.career?.icon ?? "🌟"}</div>

          <div class="this-certifies">${locale === "en" ? "This certifies that" : "نشهد بأن"}</div>
          <div class="name">${childName || (locale === "en" ? "Future Star" : "نجم المستقبل")}</div>
          <div class="is-a">${locale === "en" ? "will be an amazing" : "سيكون"}</div>
          <div class="career">${locale === "en" ? "Future " : ""}${careerName}${locale === "ar" ? " المستقبلي" : ""}</div>

          <div class="date">${dateStr}</div>
          <div class="footer">
            ${locale === "en" ? "Generated with love by" : "تم إنشاؤه بمحبة بواسطة"} Future Me AI • ${appUrl}
          </div>
        </div>
      </div>
      <button class="print-btn no-print" onclick="window.print()">
        ${locale === "en" ? "🖨️ Print Certificate" : "🖨️ طباعة الشهادة"}
      </button>
    </body>
    </html>
  `;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
