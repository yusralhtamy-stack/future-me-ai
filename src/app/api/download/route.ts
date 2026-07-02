import { NextRequest, NextResponse } from "next/server";
import { getGeneratedImageById } from "@/lib/db/queries/images";
import { supabaseAdmin } from "@/lib/db/supabase";
import sharp from "sharp";

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    const format = (req.nextUrl.searchParams.get("format") ?? "jpg") as "jpg" | "png";

    if (!id) return NextResponse.json({ error: "Image ID required" }, { status: 400 });

    const image = await getGeneratedImageById(id);
    if (!image?.generatedImageUrl) return NextResponse.json({ error: "Image not found" }, { status: 404 });

    // Track download
    await supabaseAdmin.from("downloads").insert({
      generated_image_id: id,
      format,
      ip_address: req.headers.get("x-forwarded-for") ?? "unknown",
    });

    // Fetch and optimize image
    const res = await fetch(image.generatedImageUrl);
    const buffer = Buffer.from(await res.arrayBuffer());
    let optimized: Buffer;

    if (format === "png") {
      optimized = await sharp(buffer).png({ quality: 95 }).toBuffer();
    } else {
      optimized = await sharp(buffer).jpeg({ quality: 95 }).toBuffer();
    }

    return new NextResponse(new Uint8Array(optimized), {
      headers: {
        "Content-Type": format === "png" ? "image/png" : "image/jpeg",
        "Content-Disposition": `attachment; filename="future-me-${id.slice(0, 8)}.${format}"`,
        "Cache-Control": "no-cache",
      },
    });
  } catch (err) {
    console.error("Download error:", err);
    return NextResponse.json({ error: "Download failed" }, { status: 500 });
  }
}
