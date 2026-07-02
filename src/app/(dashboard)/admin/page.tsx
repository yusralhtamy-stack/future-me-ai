import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getUserByClerkId } from "@/lib/db/queries/users";
import { getAllUsers } from "@/lib/db/queries/users";
import { supabaseAdmin } from "@/lib/db/supabase";
import { APP_CONFIG } from "@/config/app";
import { AdminClient } from "./admin-client";

async function getDashboardStats() {
  const [
    { count: totalUsers },
    { count: totalImages },
    { count: totalDownloads },
    { data: topCareersData },
    { data: dailyData },
  ] = await Promise.all([
    supabaseAdmin.from("users").select("*", { count: "exact", head: true }),
    supabaseAdmin.from("generated_images").select("*", { count: "exact", head: true }).eq("status", "completed"),
    supabaseAdmin.from("downloads").select("*", { count: "exact", head: true }),
    supabaseAdmin.from("generated_images")
      .select("career_id, careers(name_en, name_ar, icon, color, slug)")
      .eq("status", "completed")
      .limit(500),
    supabaseAdmin.from("generated_images")
      .select("created_at")
      .eq("status", "completed")
      .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order("created_at"),
  ]);

  // Process top careers
  const careerCounts: Record<string, number> = {};
  const careerInfo: Record<string, { nameEn: string; nameAr: string; icon: string; color: string; slug: string }> = {};
  (topCareersData ?? []).forEach((item: Record<string, unknown>) => {
    const career = item.careers as { name_en: string; name_ar: string; icon: string; color: string; slug: string } | null;
    if (career && item.career_id) {
      const cid = item.career_id as string;
      careerCounts[cid] = (careerCounts[cid] ?? 0) + 1;
      careerInfo[cid] = { nameEn: career.name_en, nameAr: career.name_ar, icon: career.icon, color: career.color, slug: career.slug };
    }
  });
  const topCareers = Object.entries(careerCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([id, count]) => ({ id, count, ...careerInfo[id] }));

  // Process daily stats
  const dayMap: Record<string, number> = {};
  (dailyData ?? []).forEach((item: { created_at: string }) => {
    const day = item.created_at.slice(0, 10);
    dayMap[day] = (dayMap[day] ?? 0) + 1;
  });
  const dailyStats = Object.entries(dayMap).sort(([a], [b]) => a.localeCompare(b)).slice(-14);

  return {
    totalUsers: totalUsers ?? 0,
    totalImages: totalImages ?? 0,
    totalDownloads: totalDownloads ?? 0,
    topCareers,
    dailyStats,
  };
}

export default async function AdminPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) redirect("/");
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const user = await getUserByClerkId(userId);
  if (!user || (user.role !== "admin" && !APP_CONFIG.adminIds.includes(userId))) {
    redirect("/dashboard");
  }

  const [stats, users] = await Promise.all([
    getDashboardStats(),
    getAllUsers(50, 0),
  ]);

  return <AdminClient stats={stats} users={users} />;
}
