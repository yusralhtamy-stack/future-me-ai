# Future Me AI — Deployment Guide

## Prerequisites

- Node.js 20+
- npm/pnpm/yarn
- Accounts: Clerk, Supabase, OpenAI, Vercel, Resend (optional)

## 1. Clone & Install

```bash
git clone <repo>
cd future-me-ai
npm install
```

## 2. Environment Variables

Copy `.env.local.example` to `.env.local` and fill in all values:

```bash
cp .env.local.example .env.local
```

### Required Variables

| Variable | Where to get it |
|----------|----------------|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | [Clerk Dashboard](https://dashboard.clerk.com) → API Keys |
| `CLERK_SECRET_KEY` | Clerk Dashboard → API Keys |
| `NEXT_PUBLIC_SUPABASE_URL` | [Supabase Dashboard](https://supabase.com) → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Settings → API |
| `OPENAI_API_KEY` | [OpenAI Platform](https://platform.openai.com) → API Keys |
| `RESEND_API_KEY` | [Resend](https://resend.com) → API Keys |

## 3. Database Setup

1. Go to Supabase → SQL Editor
2. Run the entire contents of `src/lib/db/schema.sql`
3. Create two storage buckets: `originals` and `generated` (set to public)

## 4. Clerk Webhook

1. Go to Clerk Dashboard → Webhooks
2. Create a new webhook pointing to `https://yourdomain.com/api/webhooks/clerk`
3. Subscribe to events: `user.created`, `user.updated`, `user.deleted`
4. Copy the webhook secret to `CLERK_WEBHOOK_SECRET`

## 5. Local Development

```bash
npm run dev
```

Visit `http://localhost:3000`

## 6. Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Or connect your GitHub repo to Vercel and set environment variables in the Vercel dashboard.

### Vercel Environment Variables

Set all variables from `.env.local` in Vercel Dashboard → Settings → Environment Variables.

## 7. Seed Careers

The careers are auto-seeded on first API call to `/api/careers`. 
Or run manually: visit `/api/careers` once after deployment.

## 8. Set Admin Users

Add your Clerk user IDs (format: `user_xxxxx`) to `ADMIN_USER_IDS` comma-separated.

## 9. Monitoring

- **Sentry**: Add `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN`
- **PostHog**: Add `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST`

## Architecture Overview

```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Sign in/up pages
│   ├── (main)/generate/   # Core generation flow
│   ├── (dashboard)/       # User & Admin dashboards
│   ├── api/               # REST API routes
│   └── result/            # Shareable result pages
├── components/
│   ├── ui/                # Base UI components
│   ├── shared/            # Shared components
│   ├── landing/           # Landing page sections
│   ├── photo/             # Photo upload components
│   ├── career/            # Career selection
│   └── result/            # Result viewer & loading
├── lib/
│   ├── ai/                # AI provider layer (OpenAI, Stability, etc.)
│   ├── db/                # Supabase queries
│   ├── storage/           # File storage utilities
│   ├── email/             # Email sending (Resend)
│   └── validators/        # Zod validation schemas
├── hooks/                 # Custom React hooks
├── types/                 # TypeScript types
└── config/                # App & career configuration
```

## Switching AI Providers

Change `AI_PROVIDER` env variable:
- `openai` (default) — GPT-Image API (best identity preservation)
- `stability` — Stability AI SDXL

To add a new provider, create `src/lib/ai/providers/yourprovider.ts` implementing the `AIProvider` interface, then register it in `src/lib/ai/providers/index.ts`.
