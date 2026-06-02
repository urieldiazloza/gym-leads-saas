# GymLeads Full SaaS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir GymLeads en un SaaS vendible para gimnasios que capture leads, automatice seguimiento, cobre suscripciones, mida conversiones y evolucione hacia gestion operativa de miembros, pagos, asistencia y retencion.

**Architecture:** Mantener Next.js App Router con rutas por `slug` (`/[slug]`, `/[slug]/admin`, `/api/[slug]/*`) y Supabase como base multi-tenant. Todo dato operativo debe llevar `gym_id` y, cuando aplique, `branch_id`. Las APIs deben validar sesion/tenant internamente; `proxy.ts` solo ayuda a redirigir, no sustituye autorizacion.

**Tech Stack:** Next.js 16.2.1, React 19.2.4, TypeScript 5, Supabase JS v2, Tailwind v4, bcryptjs, Vercel Cron. Futuro: Stripe para billing SaaS, WhatsApp Business API por gimnasio, test runner para unit/e2e.

---

## Ground Rules

- Antes de editar archivos Next.js, leer la documentacion local en `node_modules/next/dist/docs/`; en Next 16 el middleware se llama `proxy.ts`.
- No tocar cambios ajenos fuera del alcance de cada fase.
- Preferir rutas nuevas por `slug`; retirar gradualmente rutas legacy sin `slug`.
- Cada fase debe dejar software utilizable y verificable.
- Cada tabla nueva debe considerar `gym_id`, indices utiles, RLS y migracion Supabase.
- Cada endpoint protegido debe validar que `session.gymId === gym.id`.

---

## Phase 1: SaaS Vendible y Seguro

**Outcome:** Un gimnasio puede registrarse, recibir leads, ver dashboard, ejecutar seguimiento automatico y no caer en rutas rotas.

### Task 1.1: Fix cron multi-tenant

**Files:**
- Modify: `app/api/follow-up/run/route.ts`
- Read: `lib/gyms.ts`, `lib/leads.ts`, `lib/follow-up-config.ts`, `vercel.json`

- [ ] Replace the 410 placeholder with a scheduler route.
- [ ] Validate `Authorization: Bearer <FOLLOW_UP_SCHEDULER_SECRET>`.
- [ ] Load active gyms (`trial`, `basic`, `pro`) from Supabase.
- [ ] Skip expired trials.
- [ ] Call `processPendingFollowUps(gym.id, gym)` per gym.
- [ ] Return per-gym processed/failed counts.
- [ ] Run `npm run lint`.
- [ ] Run `npm run build`.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto; automatizacion real es clave para vender "seguimiento sin trabajo manual".  
**Dependencies:** `gyms`, `leads`, `follow_up_logs`, `FOLLOW_UP_SCHEDULER_SECRET`.

### Task 1.2: Create billing fallback page

**Files:**
- Create: `app/[slug]/admin/billing/page.tsx`
- Modify: `app/[slug]/admin/admin-nav.tsx`
- Read: `lib/gyms.ts`

- [ ] Create a server page that loads the gym by slug.
- [ ] Show current plan, trial end, and subscription status.
- [ ] If Stripe is not implemented, show "billing manual pendiente" and clear next steps.
- [ ] Add nav item for Billing.
- [ ] Keep the existing redirect from inactive gyms functional.

**Priority:** Alta  
**Difficulty:** Baja  
**Business impact:** Alto; removes a broken route in the paid-plan flow.  
**Dependencies:** `gyms.plan`, `gyms.trial_ends_at`.

### Task 1.3: Remove or redirect legacy unscoped routes

**Files:**
- Modify or delete: `app/admin/*`
- Modify or delete: `app/api/leads/*`
- Modify or delete: `app/api/admin/*`
- Modify: `app/ui/lead-form.tsx`

- [ ] Ensure public lead forms always post to `/api/[slug]/leads` in tenant contexts.
- [ ] Redirect old `/admin` to `/register` or a clear tenant selection page.
- [ ] Return 410 for old unscoped APIs or remove them after migration.
- [ ] Verify no UI links point to old APIs.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto; prevents tenant confusion and security risk.  
**Dependencies:** Working slug routes.

### Task 1.4: Harden tenant authorization

**Files:**
- Modify: `app/api/[slug]/**/*.ts`
- Modify: `proxy.ts`
- Optional create: `lib/tenant-auth.ts`

- [ ] Extract shared helper to verify session and gym ownership.
- [ ] Use it in status updates, settings, follow-up, billing, WhatsApp tests.
- [ ] Keep `proxy.ts` for UX redirects only.
- [ ] Add negative tests once test runner exists.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto; required for trust in a SaaS multi-gym.  
**Dependencies:** `admin_session` token with `gymId`.

### Task 1.5: Clean production documentation

**Files:**
- Modify: `README.md`
- Modify: `.env.example`

- [ ] Replace default Next.js README with GymLeads setup.
- [ ] Document Supabase migrations, env vars, cron, seed demo, and deployment.
- [ ] Fix obsolete `ADMIN_PASSWORD`; auth is now per gym.

**Priority:** Media  
**Difficulty:** Baja  
**Business impact:** Medio; reduces launch friction.  
**Dependencies:** Phase 1 behavior.

---

## Phase 2: CRM Comercial de Leads

**Outcome:** El gimnasio no solo recibe leads; puede trabajarlos como pipeline comercial.

### Task 2.1: Lead detail and timeline

**Files:**
- Create: `app/[slug]/admin/leads/[id]/page.tsx`
- Modify: `lib/leads.ts`
- Modify: `app/[slug]/admin/page.tsx`

- [ ] Add `getLeadById(id, gymId)`.
- [ ] Link table rows to lead detail.
- [ ] Show lead fields, status, follow-up progress, and follow-up logs.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Tenant auth.

### Task 2.2: Internal notes

**Files:**
- Create: `supabase/migrations/*_create_lead_notes.sql`
- Create: `lib/lead-notes.ts`
- Create: `app/api/[slug]/leads/[id]/notes/route.ts`
- Modify: `app/[slug]/admin/leads/[id]/page.tsx`

- [ ] Create `lead_notes` with `gym_id`, `lead_id`, `body`, `created_at`.
- [ ] Add note form and timeline rendering.
- [ ] Validate ownership before insert/read.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Lead detail.

### Task 2.3: Better pipeline states

**Files:**
- Create migration altering `leads.status`
- Modify: `lib/lead-types.ts`, `lib/leads.ts`
- Modify: `lead-status-select.tsx`, dashboard metrics

- [ ] Add states: `visit_scheduled`, `trial_done`, `payment_pending`, `member`.
- [ ] Update labels, filters, metrics, and status select.
- [ ] Keep old states compatible.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Dashboard metrics.

### Task 2.4: Lead source tracking

**Files:**
- Create migration adding `source`, `campaign`, `utm_*`
- Modify: `app/ui/lead-form.tsx`
- Modify: `app/api/[slug]/leads/route.ts`
- Modify: `lib/leads.ts`

- [ ] Capture query params from landing pages.
- [ ] Store source metadata with the lead.
- [ ] Add source filter/report in dashboard.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Lead form.

---

## Phase 3: WhatsApp Real por Gimnasio

**Outcome:** Cada tenant configura su WhatsApp, templates y pruebas sin tocar env vars globales.

### Task 3.1: Per-gym WhatsApp config

**Files:**
- Modify: `lib/follow-up-config.ts`
- Modify: `lib/whatsapp.ts`
- Modify: `lib/follow-up.ts`
- Modify: `lib/leads.ts`
- Modify: `lib/gyms.ts`

- [ ] Stop reading live delivery config only from global env.
- [ ] Build WhatsApp config from the current `Gym`.
- [ ] Preserve simulated mode as default.

**Priority:** Alta  
**Difficulty:** Alta  
**Business impact:** Alto  
**Dependencies:** `gyms.whatsapp_*` columns.

### Task 3.2: WhatsApp settings UI and test

**Files:**
- Modify: `app/[slug]/admin/settings/page.tsx`
- Create: `app/[slug]/admin/settings/whatsapp-form.tsx`
- Create: `app/api/[slug]/whatsapp/test/route.ts`

- [ ] Add mode selector, API URL, token, phone ID, and template names.
- [ ] Add test send endpoint and UI.
- [ ] Store sensitive values carefully; mask tokens in UI.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Task 3.1.

### Task 3.3: Sequence customization

**Files:**
- Create migrations for `follow_up_sequences`
- Modify: `lib/follow-up-templates.ts`
- Create settings UI

- [ ] Allow day 0, day 1, day 3 copy/timing per gym.
- [ ] Keep defaults for new gyms.

**Priority:** Media  
**Difficulty:** Alta  
**Business impact:** Alto  
**Dependencies:** Stable follow-up dispatch.

---

## Phase 4: SaaS Billing y Monetizacion

**Outcome:** GymLeads puede cobrar mensualidad, aplicar limites y bloquear cuentas vencidas.

### Task 4.1: Stripe checkout

**Files:**
- Create: `lib/stripe.ts`
- Create: `app/api/[slug]/billing/checkout/route.ts`
- Modify: `app/[slug]/admin/billing/page.tsx`
- Modify: `package.json`

- [ ] Add Stripe SDK.
- [ ] Create checkout session for Basic/Pro.
- [ ] Redirect admin to Stripe.

**Priority:** Alta  
**Difficulty:** Alta  
**Business impact:** Muy alto  
**Dependencies:** Billing fallback page.

### Task 4.2: Stripe portal and webhooks

**Files:**
- Create: `app/api/[slug]/billing/portal/route.ts`
- Create: `app/api/webhooks/stripe/route.ts`
- Modify: `lib/gyms.ts`

- [ ] Sync customer and subscription IDs.
- [ ] Update `gyms.plan` on subscription changes.
- [ ] Handle cancellation and failed payments.

**Priority:** Alta  
**Difficulty:** Alta  
**Business impact:** Muy alto  
**Dependencies:** Stripe checkout.

### Task 4.3: Plan limits

**Files:**
- Create: `lib/plan-limits.ts`
- Modify: `app/api/[slug]/leads/route.ts`
- Modify: `app/api/follow-up/run/route.ts`
- Modify: billing/dashboard UI

- [ ] Enforce monthly lead limits.
- [ ] Gate WhatsApp live and advanced features by plan.
- [ ] Show usage in Billing.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Stripe synced plans.

---

## Phase 5: Owner Dashboard and Business Insights

**Outcome:** El dueno ve dinero, conversion, perdida y acciones urgentes.

### Task 5.1: Executive dashboard

**Files:**
- Modify: `app/[slug]/admin/page.tsx`
- Create: `lib/reports.ts`

- [ ] Show conversion rate, pending leads, failed follow-ups, won leads, and lost leads.
- [ ] Add "attention needed" cards.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Muy alto  
**Dependencies:** CRM pipeline.

### Task 5.2: Money-loss insights

**Files:**
- Create: `lib/business-insights.ts`
- Modify: dashboard

- [ ] Estimate lost revenue from uncontacted leads.
- [ ] Estimate unpaid/expired memberships once memberships exist.
- [ ] Surface direct actions.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Muy alto  
**Dependencies:** Leads now; memberships later.

### Task 5.3: Financial reports

**Files:**
- Create: `lib/finance-reports.ts`
- Create: `app/[slug]/admin/reports/page.tsx`

- [ ] Monthly revenue, overdue, renewals, cancellations.
- [ ] Export CSV.

**Priority:** Media  
**Difficulty:** Alta  
**Business impact:** Alto  
**Dependencies:** Payments module.

---

## Phase 6: Members, Memberships, Payments

**Outcome:** El producto empieza a operar el gimnasio, no solo vender.

### Task 6.1: Members module

**Files:**
- Create migration for `members`
- Create: `lib/members.ts`
- Create: `app/[slug]/admin/members/page.tsx`
- Create: `app/[slug]/admin/members/[id]/page.tsx`

- [ ] Convert won leads to members.
- [ ] Store contact, status, start date, and notes.

**Priority:** Alta  
**Difficulty:** Alta  
**Business impact:** Muy alto  
**Dependencies:** CRM pipeline.

### Task 6.2: Membership plans and renewals

**Files:**
- Create migrations for `membership_plans`, `member_memberships`
- Create: `lib/memberships.ts`
- Modify: member detail UI

- [ ] Create monthly/weekly/annual plans.
- [ ] Track start/end dates and active/expired state.

**Priority:** Alta  
**Difficulty:** Alta  
**Business impact:** Muy alto  
**Dependencies:** Members.

### Task 6.3: Payments and overdue alerts

**Files:**
- Create migration for `payments`
- Create: `lib/payments.ts`
- Modify: member detail and dashboard
- Modify: follow-up/WhatsApp alert logic

- [ ] Register payments and debt.
- [ ] Alert expired or overdue members.

**Priority:** Alta  
**Difficulty:** Alta  
**Business impact:** Muy alto  
**Dependencies:** Memberships and WhatsApp.

---

## Phase 7: Attendance, Access, Classes

**Outcome:** El gimnasio controla entrada, asistencia y clases.

### Task 7.1: Check-in and access control

**Files:**
- Create migration for `attendance`
- Create: `lib/access-control.ts`
- Create: `app/[slug]/admin/check-in/page.tsx`

- [ ] Check member by phone/name/QR.
- [ ] Allow active members, flag expired members.

**Priority:** Media  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Members and memberships.

### Task 7.2: Classes and reservations

**Files:**
- Create migrations for `trainers`, `classes`, `class_sessions`, `bookings`
- Create: `app/[slug]/admin/classes/*`
- Create: `lib/classes.ts`

- [ ] Create class schedules and capacity.
- [ ] Register bookings, cancellations, and no-shows.

**Priority:** Media  
**Difficulty:** Alta  
**Business impact:** Alto  
**Dependencies:** Members.

---

## Phase 8: Roles, Branches, Team

**Outcome:** El SaaS soporta equipos y sucursales.

### Task 8.1: Users and roles

**Files:**
- Create migrations for `gym_users`, `invitations`
- Create: `lib/users.ts`, `lib/permissions.ts`
- Create: `app/[slug]/admin/team/*`

- [ ] Add owner, admin, sales, coach, reception roles.
- [ ] Gate routes and actions by permission.

**Priority:** Alta  
**Difficulty:** Alta  
**Business impact:** Alto  
**Dependencies:** Tenant auth.

### Task 8.2: Branches

**Files:**
- Create migration for `branches`
- Modify operational tables to include `branch_id`
- Modify settings/dashboard filters

- [ ] Allow one gym to manage multiple locations.
- [ ] Filter reports, leads, members, attendance by branch.

**Priority:** Media  
**Difficulty:** Alta  
**Business impact:** Alto  
**Dependencies:** Stable core modules.

### Task 8.3: Audit logs

**Files:**
- Create migration for `audit_logs`
- Create: `lib/audit.ts`
- Wrap key API actions

- [ ] Record status changes, payment changes, settings changes, access events.

**Priority:** Media  
**Difficulty:** Media  
**Business impact:** Medio  
**Dependencies:** Users and roles.

---

## Phase 9: UX, Onboarding, Marketing

**Outcome:** El producto se siente profesional y facil de vender.

### Task 9.1: SaaS marketing landing

**Files:**
- Modify: `app/page.tsx`

- [ ] Replace gym demo landing with GymLeads commercial landing.
- [ ] CTA to `/register`.
- [ ] Explain capture, WhatsApp automation, dashboard, pricing.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Billing/pricing copy.

### Task 9.2: Onboarding checklist

**Files:**
- Create: `app/[slug]/admin/onboarding/page.tsx`
- Modify: dashboard/settings

- [ ] Guide setup: profile, WhatsApp, first lead, billing.
- [ ] Show progress and next action.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Phase 1 and WhatsApp settings.

### Task 9.3: Mobile dashboard polish

**Files:**
- Modify: `app/[slug]/admin/page.tsx`
- Modify: `app/[slug]/admin/admin-shell.tsx`
- Modify: `app/globals.css`

- [ ] Make tables usable on mobile.
- [ ] Keep filters and lead actions accessible.

**Priority:** Media  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Existing dashboard.

---

## Phase 10: Quality, DevOps, Observability

**Outcome:** El producto puede mantenerse y venderse con menor riesgo.

### Task 10.1: Test runner and coverage

**Files:**
- Modify: `package.json`
- Create: `tests/**/*`

- [ ] Add unit tests for lead validation, session verification, tenant auth.
- [ ] Add e2e for register -> lead -> admin -> follow-up.

**Priority:** Alta  
**Difficulty:** Media  
**Business impact:** Alto  
**Dependencies:** Stable Phase 1.

### Task 10.2: Supabase generated types

**Files:**
- Create: `lib/database.types.ts`
- Modify: `lib/supabase.ts`

- [ ] Generate DB types.
- [ ] Type Supabase clients.

**Priority:** Media  
**Difficulty:** Media  
**Business impact:** Medio  
**Dependencies:** Supabase CLI/project.

### Task 10.3: Observability and production checklist

**Files:**
- Create: `lib/logger.ts`
- Modify: API routes
- Modify: `README.md`

- [ ] Log failed follow-ups and API errors consistently.
- [ ] Document env vars, cron, migrations, seed, deploy, rollback.

**Priority:** Media  
**Difficulty:** Media  
**Business impact:** Medio  
**Dependencies:** Deployment target.

---

## Initial Execution Choice

Start with **Task 1.1: Fix cron multi-tenant** because it is scoped, high-impact, and turns existing follow-up logic into real SaaS automation without waiting for Stripe or broader CRM changes.

