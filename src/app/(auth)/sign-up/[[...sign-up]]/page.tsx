import { SignUp } from "@clerk/nextjs";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export default function SignUpPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) redirect("/");
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-purple-50 to-pink-50 dark:from-violet-950 dark:via-purple-950 dark:to-pink-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <span className="font-black text-2xl gradient-text">Future Me AI</span>
          </Link>
          <p className="text-[var(--muted-foreground)]">Create your account to save and revisit your magical photos</p>
        </div>
        <SignUp
          appearance={{
            elements: {
              card: "shadow-2xl rounded-3xl border border-purple-100",
              headerTitle: "text-2xl font-black",
              formButtonPrimary: "bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-90",
            },
          }}
        />
      </div>
    </div>
  );
}
