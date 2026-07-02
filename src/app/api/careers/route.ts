import { NextResponse } from "next/server";
import { getAllCareers, seedCareers } from "@/lib/db/queries/careers";
import { CAREERS } from "@/config/careers";

export const revalidate = 3600;

export async function GET() {
  try {
    let careers = await getAllCareers();

    if (careers.length === 0) {
      await seedCareers(CAREERS);
      careers = await getAllCareers();
    }

    return NextResponse.json({ careers });
  } catch (err) {
    console.error("Careers API: DB unavailable, returning static careers:", err);
    // Fallback to static config so the UI works without a DB
    const staticCareers = CAREERS.map((c, i) => ({
      id: c.slug,
      slug: c.slug,
      nameEn: c.nameEn,
      nameAr: c.nameAr,
      category: c.category,
      icon: c.icon,
      color: c.color,
      gradient: c.gradient,
      environment: c.environment,
      accessories: c.accessories,
      promptTemplate: c.promptTemplate,
      sortOrder: i,
      isActive: true,
      createdAt: new Date().toISOString(),
    }));
    return NextResponse.json({ careers: staticCareers });
  }
}
