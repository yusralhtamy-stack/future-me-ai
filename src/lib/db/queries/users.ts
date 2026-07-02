import { supabaseAdmin } from "../supabase";
import type { User } from "@/types";

export async function upsertUser(data: {
  clerkId: string;
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
}): Promise<User | null> {
  const { data: user, error } = await supabaseAdmin
    .from("users")
    .upsert(
      {
        clerk_id: data.clerkId,
        email: data.email,
        name: data.name ?? null,
        avatar_url: data.avatarUrl ?? null,
      },
      { onConflict: "clerk_id" }
    )
    .select()
    .single();

  if (error) { console.error("upsertUser error:", error); return null; }
  return mapUser(user);
}

export async function getUserByClerkId(clerkId: string): Promise<User | null> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select()
    .eq("clerk_id", clerkId)
    .single();

  if (error || !data) return null;
  return mapUser(data);
}

export async function getAllUsers(limit = 50, offset = 0): Promise<User[]> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select()
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error || !data) return [];
  return data.map(mapUser);
}

export async function deleteUser(id: string): Promise<void> {
  await supabaseAdmin.from("users").delete().eq("id", id);
}

function mapUser(raw: Record<string, unknown>): User {
  return {
    id: raw.id as string,
    clerkId: raw.clerk_id as string,
    email: raw.email as string,
    name: raw.name as string | null,
    avatarUrl: raw.avatar_url as string | null,
    role: raw.role as User["role"],
    locale: raw.locale as User["locale"],
    createdAt: raw.created_at as string,
    updatedAt: raw.updated_at as string,
  };
}
