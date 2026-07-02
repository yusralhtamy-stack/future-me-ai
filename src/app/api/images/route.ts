import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getUserImages, deleteGeneratedImage } from "@/lib/db/queries/images";
import { getUserByClerkId } from "@/lib/db/queries/users";

async function getClerkUserId(): Promise<string | null> {
  try {
    const { userId } = await auth();
    return userId;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const clerkUserId = await getClerkUserId();
    if (!clerkUserId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await getUserByClerkId(clerkUserId);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const searchParams = req.nextUrl.searchParams;
    const limit = Math.min(Number(searchParams.get("limit") ?? 20), 100);
    const offset = Number(searchParams.get("offset") ?? 0);

    const images = await getUserImages(user.id, limit, offset);
    return NextResponse.json({ images });
  } catch (err) {
    console.error("Images API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const clerkUserId = await getClerkUserId();
    if (!clerkUserId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await req.json() as { id: string };
    if (!id) return NextResponse.json({ error: "Image ID required" }, { status: 400 });

    await deleteGeneratedImage(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete image error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
