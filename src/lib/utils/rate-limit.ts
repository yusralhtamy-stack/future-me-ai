import { supabaseAdmin } from "@/lib/db/supabase";
import { APP_CONFIG } from "@/config/app";

export async function checkRateLimit(identifier: string, action = "generate"): Promise<{
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}> {
  const windowStart = new Date();
  windowStart.setTime(windowStart.getTime() - APP_CONFIG.rateLimit.window);

  const { count } = await supabaseAdmin
    .from("rate_limits")
    .select("*", { count: "exact", head: true })
    .eq("identifier", identifier)
    .eq("action", action)
    .gte("created_at", windowStart.toISOString());

  const currentCount = count ?? 0;
  const allowed = currentCount < APP_CONFIG.rateLimit.max;
  const remaining = Math.max(0, APP_CONFIG.rateLimit.max - currentCount);
  const resetAt = new Date(windowStart.getTime() + APP_CONFIG.rateLimit.window);

  if (allowed) {
    await supabaseAdmin.from("rate_limits").insert({ identifier, action });
  }

  return { allowed, remaining, resetAt };
}
