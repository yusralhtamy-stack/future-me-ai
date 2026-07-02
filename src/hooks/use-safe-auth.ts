"use client";

import { useAuth } from "@clerk/nextjs";

// NEXT_PUBLIC_ vars are inlined at build time.
// We select between two stable functions at module init, not during render —
// so neither function violates the Rules of Hooks.
const HAS_CLERK = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

function useClerkAuth() {
  const { isSignedIn, isLoaded, userId } = useAuth();
  return { isSignedIn, isLoaded, userId };
}

function useNoAuth() {
  return {
    isSignedIn: false as boolean | undefined,
    isLoaded: true,
    userId: null as string | null | undefined,
  };
}

export const useSafeAuth = HAS_CLERK ? useClerkAuth : useNoAuth;
