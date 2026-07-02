"use client";

import posthog from "posthog-js";

let initialized = false;

export function initPostHog() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://app.posthog.com";
  if (!key || initialized || typeof window === "undefined") return;

  posthog.init(key, {
    api_host: host,
    person_profiles: "identified_only",
    capture_pageview: false,
    loaded: () => { initialized = true; },
  });
}

export function trackEvent(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  posthog.capture(event, properties);
}

export function identifyUser(userId: string, traits?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  posthog.identify(userId, traits);
}

export function resetUser() {
  if (typeof window === "undefined") return;
  posthog.reset();
}

export const EVENTS = {
  PHOTO_UPLOADED: "photo_uploaded",
  CAREER_SELECTED: "career_selected",
  GENERATION_STARTED: "generation_started",
  GENERATION_COMPLETED: "generation_completed",
  GENERATION_FAILED: "generation_failed",
  IMAGE_DOWNLOADED: "image_downloaded",
  IMAGE_SHARED: "image_shared",
  EMAIL_SENT: "email_sent",
  QR_GENERATED: "qr_generated",
  CERTIFICATE_VIEWED: "certificate_viewed",
  SIGN_UP: "sign_up",
  SIGN_IN: "sign_in",
} as const;
