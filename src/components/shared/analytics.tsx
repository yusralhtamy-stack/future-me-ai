"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { initPostHog, trackEvent } from "@/lib/monitoring/posthog";

export function Analytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    initPostHog();
  }, []);

  useEffect(() => {
    trackEvent("$pageview", {
      $current_url: window.location.href,
      pathname,
    });
  }, [pathname, searchParams]);

  return null;
}
