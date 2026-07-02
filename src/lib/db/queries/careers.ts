import { supabaseAdmin, supabase } from "../supabase";
import type { Career, CareerCategory } from "@/types";

export async function getAllCareers(): Promise<Career[]> {
  const { data, error } = await supabase
    .from("careers")
    .select()
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error || !data) return [];
  return data.map(mapCareer);
}

export async function getCareerBySlug(slug: string): Promise<Career | null> {
  const { data, error } = await supabase
    .from("careers")
    .select()
    .eq("slug", slug)
    .single();

  if (error || !data) return null;
  return mapCareer(data);
}

export async function getCareersByCategory(category: CareerCategory): Promise<Career[]> {
  const { data, error } = await supabase
    .from("careers")
    .select()
    .eq("category", category)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error || !data) return [];
  return data.map(mapCareer);
}

export async function getCareerById(id: string): Promise<Career | null> {
  const { data, error } = await supabase
    .from("careers")
    .select()
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return mapCareer(data);
}

export async function seedCareers(careers: Omit<Career, "id" | "createdAt">[]): Promise<void> {
  for (const career of careers) {
    await supabaseAdmin.from("careers").upsert(
      {
        slug: career.slug,
        name_en: career.nameEn,
        name_ar: career.nameAr,
        category: career.category,
        icon: career.icon,
        color: career.color,
        gradient: career.gradient,
        environment: career.environment,
        accessories: career.accessories,
        prompt_template: career.promptTemplate,
        sort_order: career.sortOrder,
        is_active: career.isActive,
      },
      { onConflict: "slug" }
    );
  }
}

function mapCareer(raw: Record<string, unknown>): Career {
  return {
    id: raw.id as string,
    slug: raw.slug as string,
    nameEn: raw.name_en as string,
    nameAr: raw.name_ar as string,
    category: raw.category as CareerCategory,
    icon: raw.icon as string,
    color: raw.color as string,
    gradient: raw.gradient as string,
    environment: raw.environment as string,
    accessories: raw.accessories as string[],
    promptTemplate: raw.prompt_template as string,
    sortOrder: raw.sort_order as number,
    isActive: raw.is_active as boolean,
    createdAt: raw.created_at as string,
  };
}
