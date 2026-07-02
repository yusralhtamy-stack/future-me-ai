import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-violet-50 via-purple-50 to-pink-50 dark:from-violet-950 dark:via-purple-950 dark:to-pink-950 text-center p-8">
      <div className="text-8xl mb-6">🔭</div>
      <h1 className="text-6xl font-black gradient-text mb-4">404</h1>
      <h2 className="text-2xl font-bold mb-3">Page Not Found</h2>
      <p className="text-[var(--muted-foreground)] mb-8 max-w-md">
        {`This page doesn't exist. But your amazing future does!`}
      </p>
      <Link href="/">
        <Button variant="magic" size="lg">
          <Sparkles className="h-5 w-5" />
          Go Back Home
        </Button>
      </Link>
    </div>
  );
}
