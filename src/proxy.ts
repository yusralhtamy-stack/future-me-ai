import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Inlined at build time: NEXT_PUBLIC_ vars are available in Edge Runtime.
// When false, the clerkMiddleware() call in the ternary is never reached
// (JavaScript short-circuits the ternary), so no Clerk keys are needed.
const HAS_CLERK = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)", "/admin(.*)"]);

function withSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=self, microphone=(), geolocation=()");
  res.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://clerk.accounts.dev https://*.clerk.accounts.dev; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://*.supabase.co https://img.clerk.com https://images.clerk.dev https://oaidalleapiprodscus.blob.core.windows.net; connect-src 'self' https://*.clerk.accounts.dev https://clerk.dev https://*.supabase.co https://api.openai.com;"
  );
  return res;
}

export const proxy = HAS_CLERK
  ? clerkMiddleware(async (auth, req: NextRequest) => {
      if (isProtectedRoute(req)) await auth.protect();
      return withSecurityHeaders(NextResponse.next());
    })
  : (_req: NextRequest) => withSecurityHeaders(NextResponse.next());

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
