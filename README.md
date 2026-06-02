# GymLeads MVP

GymLeads is a multi-tenant SaaS MVP for gyms. It lets each gym register, get a public lead form at `/<slug>`, manage prospects in `/<slug>/admin`, and run WhatsApp follow-up cycles.

## Current Product Scope

Implemented:

- Self-serve gym registration at `/register`.
- Public gym landing page at `/<slug>`.
- Tenant-scoped lead capture through `/api/<slug>/leads`.
- Tenant-scoped admin dashboard at `/<slug>/admin`.
- Lead status changes and follow-up logs.
- Manual follow-up runner per gym.
- Scheduled multi-tenant follow-up runner at `/api/follow-up/run`.
- Billing fallback page at `/<slug>/admin/billing`.

Not implemented yet:

- Stripe checkout, portal, and webhooks.
- Per-gym WhatsApp live configuration UI.
- Full CRM timeline, lead notes, memberships, attendance, roles, branches, and financial reports.

## Tech Stack

- Next.js 16.2.1 App Router
- React 19.2.4
- TypeScript 5
- Supabase JS v2
- Tailwind CSS v4
- bcryptjs
- Vercel Cron

Important: this project uses Next.js 16. The middleware convention is now `proxy.ts`, not `middleware.ts`. Before changing Next.js routing or route handlers, read `node_modules/next/dist/docs/`.

## Local Setup

Install dependencies:

```bash
npm install
```

Create `.env.local` from `.env.example` and fill in Supabase keys:

```bash
cp .env.example .env.local
```

Run the development server:

```bash
npm run dev
```

Open:

- SaaS registration: `http://localhost:3000/register`
- Gym landing: `http://localhost:3000/<slug>`
- Gym admin: `http://localhost:3000/<slug>/admin`

## Supabase

Apply migrations in order from `supabase/migrations`.

Core tables:

- `gyms`
- `leads`
- `follow_up_logs`

All operational data must be scoped by `gym_id`. Server-side code uses `SUPABASE_SERVICE_ROLE_KEY`, so API handlers must always verify tenant ownership before reading or mutating protected data.

## Environment Variables

Required:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_SESSION_SECRET=
FOLLOW_UP_SCHEDULER_SECRET=
CRON_SECRET=
```

Current global WhatsApp/follow-up variables:

```bash
FOLLOW_UP_DELIVERY_MODE=simulated
WHATSAPP_API_URL=https://graph.facebook.com/v20.0
WHATSAPP_API_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_DEFAULT_COUNTRY_CODE=52
WHATSAPP_TEMPLATE_LANGUAGE_CODE=es_MX
WHATSAPP_TEMPLATE_DAY_0=
WHATSAPP_TEMPLATE_DAY_1=
WHATSAPP_TEMPLATE_DAY_3=
```

Note: WhatsApp config is currently global. The next product step is moving live WhatsApp configuration to each gym.

## Scheduled Follow-Ups

Vercel Cron calls:

```text
POST /api/follow-up/run
Authorization: Bearer <FOLLOW_UP_SCHEDULER_SECRET>
```

The route:

- Loads gyms with plan `trial`, `basic`, or `pro`.
- Skips expired trials.
- Processes pending follow-ups per gym.
- Returns processed and failed counts by gym.

## Demo Data

Seed demo leads for an existing gym:

```bash
npm run seed:demo -- <slug>
```

Clear previous demo data first:

```bash
npm run seed:demo -- <slug> --clear
```

## Verification

Run TypeScript:

```bash
npx tsc --noEmit
```

Run production build:

```bash
npm run build
```

Run lint:

```bash
npm run lint
```

Known lint caveat: helper files under `.claude/helpers` may fail repository-wide ESLint due CommonJS `require()` usage. App TypeScript and production build should still be verified before release.

## Implementation Plan

The current phased implementation plan is in:

```text
docs/superpowers/plans/2026-06-01-gymleads-implementation-phases.md
```

