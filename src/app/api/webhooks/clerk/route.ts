import { NextRequest, NextResponse } from "next/server";
import { Webhook } from "svix";
import { upsertUser, deleteUser } from "@/lib/db/queries/users";
import { getUserByClerkId } from "@/lib/db/queries/users";

interface ClerkUserEvent {
  type: string;
  data: {
    id: string;
    email_addresses: Array<{ email_address: string; id: string }>;
    first_name: string | null;
    last_name: string | null;
    image_url: string | null;
    primary_email_address_id: string | null;
  };
}

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.warn("CLERK_WEBHOOK_SECRET not set");
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const svixId = req.headers.get("svix-id");
  const svixTimestamp = req.headers.get("svix-timestamp");
  const svixSignature = req.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing svix headers" }, { status: 400 });
  }

  const body = await req.text();
  const wh = new Webhook(webhookSecret);

  let event: ClerkUserEvent;
  try {
    event = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkUserEvent;
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const { type, data } = event;

  if (type === "user.created" || type === "user.updated") {
    const primaryEmail = data.email_addresses.find(
      (e) => e.id === data.primary_email_address_id
    )?.email_address ?? data.email_addresses[0]?.email_address;

    if (!primaryEmail) return NextResponse.json({ error: "No email" }, { status: 400 });

    await upsertUser({
      clerkId: data.id,
      email: primaryEmail,
      name: [data.first_name, data.last_name].filter(Boolean).join(" ") || null,
      avatarUrl: data.image_url,
    });
  }

  if (type === "user.deleted") {
    const user = await getUserByClerkId(data.id);
    if (user) await deleteUser(user.id);
  }

  return NextResponse.json({ success: true });
}
