"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { GeneratedImage } from "@/types";

async function fetchImages(): Promise<GeneratedImage[]> {
  const res = await fetch("/api/images");
  if (!res.ok) throw new Error("Failed to fetch images");
  const data = await res.json() as { images: GeneratedImage[] };
  return data.images;
}

async function deleteImage(id: string): Promise<void> {
  const res = await fetch("/api/images", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) throw new Error("Failed to delete image");
}

export function useImageHistory() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["images"],
    queryFn: fetchImages,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteImage,
    onSuccess: (_, id) => {
      queryClient.setQueryData<GeneratedImage[]>(["images"], (prev) =>
        prev?.filter((img) => img.id !== id) ?? []
      );
    },
  });

  return {
    images: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    deleteImage: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
  };
}
