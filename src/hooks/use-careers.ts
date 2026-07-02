"use client";

import { useQuery } from "@tanstack/react-query";
import type { Career } from "@/types";

async function fetchCareers(): Promise<Career[]> {
  const res = await fetch("/api/careers");
  if (!res.ok) throw new Error("Failed to fetch careers");
  const data = await res.json() as { careers: Career[] };
  return data.careers;
}

export function useCareers() {
  return useQuery({
    queryKey: ["careers"],
    queryFn: fetchCareers,
    staleTime: 10 * 60 * 1000,
  });
}
