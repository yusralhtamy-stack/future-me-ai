"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error("App Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-violet-50 to-pink-50 dark:from-violet-950 dark:to-pink-950 text-center p-8">
      <AlertTriangle className="h-16 w-16 text-red-500 mb-4" />
      <h1 className="text-2xl font-black mb-2">Something went wrong!</h1>
      <p className="text-[var(--muted-foreground)] mb-6 max-w-md">{error.message}</p>
      <Button onClick={reset} variant="magic">Try Again</Button>
    </div>
  );
}
