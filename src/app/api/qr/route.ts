import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

export async function GET(req: NextRequest) {
  try {
    const url = req.nextUrl.searchParams.get("url");
    if (!url) return NextResponse.json({ error: "URL required" }, { status: 400 });

    const qrBuffer = await QRCode.toBuffer(url, {
      type: "png",
      width: 300,
      margin: 2,
      color: {
        dark: "#7C3AED",
        light: "#FFFFFF",
      },
      errorCorrectionLevel: "M",
    });

    return new NextResponse(new Uint8Array(qrBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (err) {
    console.error("QR error:", err);
    return NextResponse.json({ error: "Failed to generate QR code" }, { status: 500 });
  }
}
