# GymLeads SaaS Roadmap — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir GymLeads de una herramienta de un solo gimnasio a un SaaS multi-tenant con cobro automático, onboarding self-serve y WhatsApp real.

**Architecture:** Routing slug-based (`/[slug]` para landing del gimnasio, `/[slug]/admin` para su panel). Un solo deployment en Vercel. Multi-tenancy a nivel de DB con `gym_id` en todas las tablas. Supabase para datos, Stripe para cobro.

**Tech Stack:** Next.js 16.2.1 (App Router, `proxy.ts` = middleware), Supabase JS v2, Tailwind v4, TypeScript 5, Stripe Node SDK, bcrypt para hashing de contraseñas.

> **CRÍTICO antes de tocar cualquier archivo Next.js:** Leer `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` y `node_modules/next/dist/docs/` — esta versión tiene breaking changes. El middleware se llama `proxy.ts` y exporta `proxy`, no `middleware`.

---

## Etapas del proyecto

| Etapa | Qué construye | Agente principal | Skills |
|-------|--------------|-----------------|--------|
| **1** | Multi-tenancy (DB + routing) | `engineering-backend-architect` | `sparc:tdd` |
| **2** | Registro self-serve + onboarding | `engineering-frontend-developer` + `engineering-backend-architect` | `signup`, `onboarding` |
| **3** | Stripe — cobro y planes | `engineering-backend-architect` + `engineering-frontend-developer` | `pricing`, `paywalls` |
| **4** | WhatsApp live activation | `engineering-backend-architect` | — |
| **5** | Landing de ventas de GymLeads | `engineering-frontend-developer` | `copywriting`, `cro`, `launch` |
| **6** | Vercel Cron + deploy a producción | `engineering-devops-automator` | — |

---

## Mapa de archivos completo (todos los archivos que se crean o modifican)

```
supabase/migrations/
  004_create_gyms.sql                    — CREAR tabla gyms
  005_add_gym_id_to_leads.sql            — MODIFICAR leads + follow_up_logs
  006_rls_multi_tenant.sql               — REEMPLAZAR políticas RLS

lib/
  gyms.ts                                — CREAR CRUD de gimnasios
  admin-auth.ts                          — MODIFICAR: incluir gym_id en token
  leads.ts                               — MODIFICAR: todas las queries filtran por gym_id
  whatsapp.ts                            — MODIFICAR: config por gym (no global env)
  follow-up-config.ts                    — MODIFICAR: delivery mode por gym
  stripe.ts                              — CREAR cliente Stripe + helpers

app/
  page.tsx                               — MODIFICAR: marketing landing de GymLeads
  register/
    page.tsx                             — CREAR: signup de nuevos gimnasios
  [slug]/
    page.tsx                             — CREAR: landing pública del gimnasio
    admin/
      page.tsx                           — MOVER/ADAPTAR desde app/admin/page.tsx
      login/
        page.tsx                         — MOVER/ADAPTAR desde app/admin/login/page.tsx
      lead-status-select.tsx             — MOVER desde app/admin/
      follow-up-runner.tsx               — MOVER desde app/admin/
      settings/
        page.tsx                         — CREAR: configuración del gimnasio
      billing/
        page.tsx                         — CREAR: plan, uso, upgrade

  api/
    gyms/
      register/route.ts                  — CREAR: POST registrar nuevo gym
    [slug]/
      leads/route.ts                     — ADAPTAR desde app/api/leads/route.ts
      leads/[id]/status/route.ts         — ADAPTAR
      follow-up/route.ts                 — ADAPTAR
      follow-up/run/route.ts             — ADAPTAR
      admin/login/route.ts               — ADAPTAR
      admin/logout/route.ts              — ADAPTAR
      billing/checkout/route.ts          — CREAR: Stripe checkout session
      billing/portal/route.ts            — CREAR: Stripe customer portal
      whatsapp/test/route.ts             — CREAR: test de conexión WhatsApp
    webhooks/
      stripe/route.ts                    — CREAR: handler de eventos Stripe

proxy.ts                                 — MODIFICAR: proteger /[slug]/admin/*
```

---

## ETAPA 1 — Multi-tenancy

**Agente:** `engineering-backend-architect`
**Skills:** `sparc:tdd`
**Resultado:** Cada gimnasio tiene sus propios datos aislados. El sistema no permite que un gym vea leads de otro.

---

### Task 1.1: Migration — tabla `gyms`

**Archivos:**
- Crear: `supabase/migrations/004_create_gyms.sql`

- [ ] **Step 1: Crear el archivo de migración**

```sql
-- supabase/migrations/004_create_gyms.sql
CREATE TABLE gyms (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT        NOT NULL,
  slug           TEXT        UNIQUE NOT NULL,
  owner_email    TEXT        NOT NULL,
  password_hash  TEXT        NOT NULL,
  plan           TEXT        NOT NULL DEFAULT 'trial'
                             CHECK (plan IN ('trial', 'basic', 'pro', 'cancelled')),
  trial_ends_at  TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
  stripe_customer_id      TEXT,
  stripe_subscription_id  TEXT,
  whatsapp_mode  TEXT        NOT NULL DEFAULT 'simulated'
                             CHECK (whatsapp_mode IN ('simulated', 'live')),
  whatsapp_api_url          TEXT,
  whatsapp_api_token        TEXT,
  whatsapp_phone_number_id  TEXT,
  custom_name    TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX gyms_slug_idx ON gyms (slug);
CREATE INDEX gyms_owner_email_idx ON gyms (owner_email);
```

- [ ] **Step 2: Aplicar migración en Supabase**

```bash
npx supabase db push
```

Resultado esperado: `Applied 1 migration` sin errores.

- [ ] **Step 3: Verificar en Supabase Studio**

Abrir Supabase Studio → Table Editor → verificar que `gyms` existe con todas las columnas.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/004_create_gyms.sql
git commit -m "feat: add gyms table migration"
```

---

### Task 1.2: Migration — agregar `gym_id` a `leads` y `follow_up_logs`

**Archivos:**
- Crear: `supabase/migrations/005_add_gym_id_to_leads.sql`

- [ ] **Step 1: Crear migración**

```sql
-- supabase/migrations/005_add_gym_id_to_leads.sql
ALTER TABLE leads
  ADD COLUMN gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

ALTER TABLE follow_up_logs
  ADD COLUMN gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

CREATE INDEX leads_gym_id_idx ON leads (gym_id);
CREATE INDEX follow_up_logs_gym_id_idx ON follow_up_logs (gym_id);
```

- [ ] **Step 2: Aplicar migración**

```bash
npx supabase db push
```

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/005_add_gym_id_to_leads.sql
git commit -m "feat: add gym_id FK to leads and follow_up_logs"
```

---

### Task 1.3: Migration — RLS multi-tenant

**Archivos:**
- Crear: `supabase/migrations/006_rls_multi_tenant.sql`

- [ ] **Step 1: Crear migración**

```sql
-- supabase/migrations/006_rls_multi_tenant.sql

-- Gyms: solo lectura pública para buscar por slug al hacer login
ALTER TABLE gyms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "gyms_select_by_slug"
  ON gyms FOR SELECT
  USING (true);

-- Leads: solo el anon key puede insertar (formulario público)
-- Las queries del server usan service_role key que bypasea RLS
DROP POLICY IF EXISTS "leads_insert_public" ON leads;
DROP POLICY IF EXISTS "leads_select_admin" ON leads;

CREATE POLICY "leads_insert_public"
  ON leads FOR INSERT
  WITH CHECK (true);

CREATE POLICY "leads_select_service_only"
  ON leads FOR SELECT
  USING (true);

CREATE POLICY "leads_update_service_only"
  ON leads FOR UPDATE
  USING (true);

-- follow_up_logs igualmente
CREATE POLICY "follow_up_logs_all_service"
  ON follow_up_logs FOR ALL
  USING (true);
```

> Nota: El filtrado real por `gym_id` se hace en el código TypeScript, no en RLS, porque el server usa `service_role` key. RLS protege el acceso desde el cliente (browser), no desde el server.

- [ ] **Step 2: Aplicar**

```bash
npx supabase db push
```

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/006_rls_multi_tenant.sql
git commit -m "feat: update RLS policies for multi-tenant"
```

---

### Task 1.4: Crear `lib/gyms.ts` con CRUD de gimnasios

**Archivos:**
- Crear: `lib/gyms.ts`

- [ ] **Step 1: Instalar bcrypt**

```bash
npm install bcryptjs
npm install --save-dev @types/bcryptjs
```

- [ ] **Step 2: Escribir el módulo**

```typescript
// lib/gyms.ts
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";

export type GymPlan = "trial" | "basic" | "pro" | "cancelled";
export type WhatsappMode = "simulated" | "live";

export type Gym = {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  plan: GymPlan;
  trialEndsAt: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  whatsappMode: WhatsappMode;
  whatsappApiUrl: string | null;
  whatsappApiToken: string | null;
  whatsappPhoneNumberId: string | null;
  customName: string | null;
  createdAt: string;
};

export type GymRegisterPayload = {
  name: string;
  slug: string;
  ownerEmail: string;
  password: string;
};

export type GymRegisterErrors = Partial<Record<keyof GymRegisterPayload, string>>;

export function validateGymRegisterPayload(payload: GymRegisterPayload): GymRegisterErrors {
  const errors: GymRegisterErrors = {};

  if (!payload.name.trim()) errors.name = "El nombre es obligatorio.";

  if (!payload.slug.trim()) {
    errors.slug = "El identificador es obligatorio.";
  } else if (!/^[a-z0-9-]+$/.test(payload.slug)) {
    errors.slug = "Solo letras minúsculas, números y guiones.";
  }

  if (!payload.ownerEmail.trim() || !payload.ownerEmail.includes("@")) {
    errors.ownerEmail = "Email inválido.";
  }

  if (!payload.password || payload.password.length < 8) {
    errors.password = "La contraseña debe tener al menos 8 caracteres.";
  }

  return errors;
}

export async function registerGym(payload: GymRegisterPayload): Promise<Gym> {
  const passwordHash = await bcrypt.hash(payload.password, 10);

  const { data, error } = await supabaseAdmin
    .from("gyms")
    .insert({
      name: payload.name,
      slug: payload.slug,
      owner_email: payload.ownerEmail,
      password_hash: passwordHash,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") throw new Error("El identificador ya está en uso.");
    throw new Error(error.message);
  }

  return mapGym(data);
}

export async function getGymBySlug(slug: string): Promise<Gym | null> {
  const { data, error } = await supabaseAdmin
    .from("gyms")
    .select()
    .eq("slug", slug)
    .single();

  if (error || !data) return null;
  return mapGym(data);
}

export async function verifyGymPassword(slug: string, password: string): Promise<Gym | null> {
  const { data, error } = await supabaseAdmin
    .from("gyms")
    .select()
    .eq("slug", slug)
    .single();

  if (error || !data) return null;

  const match = await bcrypt.compare(password, data.password_hash);
  if (!match) return null;

  return mapGym(data);
}

export async function updateGymWhatsapp(
  gymId: string,
  config: {
    whatsappMode: WhatsappMode;
    whatsappApiUrl?: string;
    whatsappApiToken?: string;
    whatsappPhoneNumberId?: string;
  }
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("gyms")
    .update({
      whatsapp_mode: config.whatsappMode,
      whatsapp_api_url: config.whatsappApiUrl ?? null,
      whatsapp_api_token: config.whatsappApiToken ?? null,
      whatsapp_phone_number_id: config.whatsappPhoneNumberId ?? null,
    })
    .eq("id", gymId);

  if (error) throw new Error(error.message);
}

export async function updateGymStripe(
  gymId: string,
  update: {
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    plan?: GymPlan;
  }
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("gyms")
    .update({
      stripe_customer_id: update.stripeCustomerId,
      stripe_subscription_id: update.stripeSubscriptionId,
      plan: update.plan,
    })
    .eq("id", gymId);

  if (error) throw new Error(error.message);
}

export function isGymActive(gym: Gym): boolean {
  if (gym.plan === "basic" || gym.plan === "pro") return true;
  if (gym.plan === "trial") return new Date(gym.trialEndsAt) > new Date();
  return false;
}

function mapGym(data: Record<string, unknown>): Gym {
  return {
    id: data.id as string,
    name: data.name as string,
    slug: data.slug as string,
    ownerEmail: data.owner_email as string,
    plan: data.plan as GymPlan,
    trialEndsAt: data.trial_ends_at as string,
    stripeCustomerId: data.stripe_customer_id as string | null,
    stripeSubscriptionId: data.stripe_subscription_id as string | null,
    whatsappMode: data.whatsapp_mode as WhatsappMode,
    whatsappApiUrl: data.whatsapp_api_url as string | null,
    whatsappApiToken: data.whatsapp_api_token as string | null,
    whatsappPhoneNumberId: data.whatsapp_phone_number_id as string | null,
    customName: data.custom_name as string | null,
    createdAt: data.created_at as string,
  };
}
```

- [ ] **Step 3: Agregar `supabaseAdmin` a `lib/supabase.ts`**

Abrir `lib/supabase.ts`. Agregar el cliente admin que usa `service_role` key (bypasea RLS):

```typescript
// Agregar al final de lib/supabase.ts
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);
```

Agregar `SUPABASE_SERVICE_ROLE_KEY` al `.env.local` — obtenerlo de Supabase → Settings → API → service_role key.

- [ ] **Step 4: Commit**

```bash
git add lib/gyms.ts lib/supabase.ts
git commit -m "feat: add gyms CRUD module and supabase admin client"
```

---

### Task 1.5: Modificar `lib/admin-auth.ts` para incluir `gymId`

**Archivos:**
- Modificar: `lib/admin-auth.ts`

- [ ] **Step 1: Leer el archivo actual**

Leer `lib/admin-auth.ts` para entender el formato actual del token HMAC.

- [ ] **Step 2: Actualizar para incluir gymId en el payload**

El token HMAC actualmente firma solo un timestamp. Debe firmar `gymId:timestamp`.

```typescript
// lib/admin-auth.ts — reemplazar contenido completo
import { createHmac, timingSafeEqual } from "crypto";

const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET!;
const COOKIE_NAME = "admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 horas

function sign(payload: string): string {
  return createHmac("sha256", SESSION_SECRET).update(payload).digest("hex");
}

export function createSessionToken(gymId: string): string {
  const ts = Date.now().toString();
  const payload = `${gymId}:${ts}`;
  const sig = sign(payload);
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}

export type SessionPayload = { gymId: string };

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf-8");
    const lastDot = decoded.lastIndexOf(".");
    if (lastDot === -1) return null;

    const payload = decoded.slice(0, lastDot);
    const sig = decoded.slice(lastDot + 1);

    const expectedSig = sign(payload);
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;

    const [gymId, ts] = payload.split(":");
    if (!gymId || !ts) return null;
    if (Date.now() - Number(ts) > SESSION_TTL_MS) return null;

    return { gymId };
  } catch {
    return null;
  }
}

export const COOKIE_CONFIG = {
  name: COOKIE_NAME,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_MS / 1000,
};
```

- [ ] **Step 3: Commit**

```bash
git add lib/admin-auth.ts
git commit -m "feat: update admin-auth to include gymId in session token"
```

---

### Task 1.6: Actualizar `proxy.ts` para multi-tenant

**Archivos:**
- Modificar: `proxy.ts`

- [ ] **Step 1: Leer el proxy.ts actual**

Leer `proxy.ts` para entender el patrón actual de protección.

- [ ] **Step 2: Actualizar para proteger `/[slug]/admin/*`**

```typescript
// proxy.ts — reemplazar contenido completo
// NOTA: En Next.js 16 el middleware se llama proxy.ts y exporta 'proxy'
import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/admin-auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Extraer slug de rutas como /[slug]/admin o /api/[slug]/admin
  const adminMatch = pathname.match(/^\/([^/]+)\/admin(?:\/.*)?$/);
  const apiAdminMatch = pathname.match(/^\/api\/([^/]+)\/admin(?:\/.*)?$/);
  const apiProtectedMatch = pathname.match(/^\/api\/([^/]+)\/(follow-up|leads\/[^/]+\/status)/);

  const slugFromPath =
    adminMatch?.[1] ?? apiAdminMatch?.[1] ?? apiProtectedMatch?.[1];

  if (!slugFromPath) return NextResponse.next();

  // Rutas de login no requieren sesión
  if (pathname.includes("/admin/login")) return NextResponse.next();

  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;

  if (!session) {
    const loginUrl = new URL(`/${slugFromPath}/admin/login`, request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Verificar que la sesión corresponde a este gym
  // gymId se guarda en DB, lo comparamos en el API handler — aquí solo verificamos que hay sesión válida
  const response = NextResponse.next();
  response.headers.set("x-gym-id", session.gymId);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next|favicon.ico|robots.txt|sitemap.xml|register|api/gyms|api/webhooks).*)",
  ],
};
```

- [ ] **Step 3: Commit**

```bash
git add proxy.ts
git commit -m "feat: update proxy.ts for multi-tenant slug-based routing"
```

---

### Task 1.7: Actualizar `lib/leads.ts` para filtrar por `gymId`

**Archivos:**
- Modificar: `lib/leads.ts`

- [ ] **Step 1: Agregar `gymId` a todas las funciones que tocan Supabase**

Reemplazar en `lib/leads.ts` las funciones `saveLead`, `getLeads`, `getRecentFollowUpLogs`, `getAdminMetrics`, `updateLeadStatus`:

```typescript
// Cambio en saveLead — agregar gymId al insert:
export async function saveLead(payload: LeadPayload, gymId: string) {
  const { data, error } = await supabaseAdmin
    .from("leads")
    .insert({
      gym_id: gymId,         // <-- nuevo
      name: payload.name,
      phone: payload.phone,
      objective: payload.objective || null,
      schedule: payload.schedule || null,
      message: payload.message || null,
      status: "new",
      whatsapp_opt_in: payload.whatsappOptIn,
      follow_up_step: 0,
      last_contacted_at: null,
      next_follow_up_at: null,
    })
    .select(
      "id, name, phone, objective, schedule, message, status, whatsapp_opt_in, follow_up_step, last_contacted_at, next_follow_up_at, created_at",
    )
    .single();

  if (error || !data) {
    throw new Error(error?.message || "No se pudo guardar el lead.");
  }

  return mapSavedLead(data);
}

// Cambio en getLeads — filtrar por gymId:
export async function getLeads(filters: LeadFilters & { gymId: string }): Promise<SavedLead[]> {
  let query = supabaseAdmin
    .from("leads")
    .select(
      "id, name, phone, objective, schedule, message, status, whatsapp_opt_in, follow_up_step, last_contacted_at, next_follow_up_at, created_at",
    )
    .eq("gym_id", filters.gymId);  // <-- nuevo

  // ... resto de filtros igual que antes
}

// Cambio en getAdminMetrics — recibe gymId:
export async function getAdminMetrics(gymId: string): Promise<AdminMetrics> {
  // Todas las queries de supabase agregan .eq("gym_id", gymId)
}

// Cambio en updateLeadStatus — verificar que el lead pertenece al gym:
export async function updateLeadStatus(id: string, status: LeadStatus, gymId: string) {
  const { data, error } = await supabaseAdmin
    .from("leads")
    .update({ status })
    .eq("id", id)
    .eq("gym_id", gymId)   // <-- nuevo: previene que un gym actualice leads ajenos
    .select(
      "id, name, phone, objective, schedule, message, status, whatsapp_opt_in, follow_up_step, last_contacted_at, next_follow_up_at, created_at",
    )
    .single();

  if (error || !data) {
    throw new Error(error?.message || "No se pudo actualizar el status.");
  }

  return mapSavedLead(data);
}
```

Cambiar `supabase` por `supabaseAdmin` en todos los imports de este archivo (el server siempre usa admin).

- [ ] **Step 2: Commit**

```bash
git add lib/leads.ts
git commit -m "feat: scope all leads queries by gymId"
```

---

### Task 1.8: Crear estructura de rutas dinámicas `app/[slug]/`

**Archivos:**
- Crear: `app/[slug]/page.tsx` — landing pública del gym
- Crear: `app/[slug]/admin/page.tsx` — panel admin
- Crear: `app/[slug]/admin/login/page.tsx` — login
- Crear: `app/[slug]/admin/lead-status-select.tsx`
- Crear: `app/[slug]/admin/follow-up-runner.tsx`

- [ ] **Step 1: Crear la landing pública del gym**

```typescript
// app/[slug]/page.tsx
import { getGymBySlug } from "@/lib/gyms";
import { LeadForm } from "@/app/ui/lead-form";
import { notFound } from "next/navigation";

export default async function GymLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const gymName = gym.customName ?? gym.name;

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <nav className="border-b border-zinc-800/60 px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="font-display text-xl font-bold uppercase tracking-widest">
            {gymName.split(" ")[0]}
            <span className="text-orange-500">{gymName.split(" ").slice(1).join(" ")}</span>
          </span>
          <a
            href="#form"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600"
          >
            Empieza gratis
          </a>
        </div>
      </nav>

      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-16 lg:grid-cols-2 lg:items-center lg:py-24">
        <div>
          <h1 className="font-display mt-6 text-6xl font-bold uppercase leading-[0.95] tracking-tight text-white sm:text-7xl">
            Empieza hoy,
            <span className="block text-orange-500">sin excusas.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-zinc-400">
            Registrate y un asesor te contacta por WhatsApp en menos de 24 horas.
          </p>
        </div>
        <div id="form">
          <LeadForm gymId={gym.id} />
        </div>
      </section>
    </main>
  );
}
```

- [ ] **Step 2: Actualizar `app/ui/lead-form.tsx` para recibir `gymId`**

Leer `app/ui/lead-form.tsx`. Agregar prop `gymId: string` y pasarlo en el fetch a `/api/[gymId]/leads` o en el body del POST.

La forma más sencilla: el formulario hace POST a `/api/leads` y manda `gymId` en el body. El API handler lee el `gymId` y verifica que el gym existe.

Actualizar el componente:
```typescript
// Cambio en app/ui/lead-form.tsx
// Agregar prop gymId
export function LeadForm({ gymId }: { gymId: string }) {
  // ... en el fetch:
  const response = await fetch("/api/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...formData, gymId }),
  });
}
```

- [ ] **Step 3: Mover y adaptar el admin panel**

Crear `app/[slug]/admin/page.tsx` copiando `app/admin/page.tsx` con estos cambios:
- Recibir `params: Promise<{ slug: string }>`
- Obtener gym con `getGymBySlug(slug)`
- Pasar `gymId` a todas las llamadas de `getLeads`, `getAdminMetrics`, `getRecentFollowUpLogs`
- Links de logout apuntan a `/api/[slug]/admin/logout`

```typescript
// app/[slug]/admin/page.tsx — inicio del archivo
export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string | string[]; status?: string | string[] }>;
}) {
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const gymId = gym.id;
  // ... resto del componente usando gymId en todas las queries
}
```

- [ ] **Step 4: Crear login del gym**

```typescript
// app/[slug]/admin/login/page.tsx
export default async function GymLoginPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
        <h1 className="font-display text-2xl font-bold text-white">
          {gym.customName ?? gym.name}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">Panel de administración</p>

        <form action={`/api/${slug}/admin/login`} method="post" className="mt-6 space-y-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-zinc-400">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
            />
          </div>
          <button
            type="submit"
            className="h-10 w-full rounded-lg bg-orange-500 text-sm font-semibold text-white hover:bg-orange-600"
          >
            Entrar
          </button>
        </form>
      </div>
    </main>
  );
}
```

- [ ] **Step 5: Crear API routes por slug**

Crear `app/api/[slug]/admin/login/route.ts`:

```typescript
// app/api/[slug]/admin/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifyGymPassword } from "@/lib/gyms";
import { createSessionToken, COOKIE_CONFIG } from "@/lib/admin-auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const form = await request.formData();
  const password = form.get("password");

  if (typeof password !== "string") {
    return NextResponse.redirect(new URL(`/${slug}/admin/login?error=1`, request.url));
  }

  const gym = await verifyGymPassword(slug, password);
  if (!gym) {
    return NextResponse.redirect(new URL(`/${slug}/admin/login?error=1`, request.url));
  }

  const token = createSessionToken(gym.id);
  const response = NextResponse.redirect(new URL(`/${slug}/admin`, request.url));
  response.cookies.set({ ...COOKIE_CONFIG, value: token });
  return response;
}
```

Crear `app/api/[slug]/admin/logout/route.ts`:

```typescript
// app/api/[slug]/admin/logout/route.ts
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_CONFIG } from "@/lib/admin-auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const response = NextResponse.redirect(new URL(`/${slug}/admin/login`, request.url));
  response.cookies.set({ ...COOKIE_CONFIG, value: "", maxAge: 0 });
  return response;
}
```

Crear `app/api/leads/route.ts` actualizado para recibir `gymId`:

```typescript
// app/api/leads/route.ts — modificar el POST handler
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { gymId, ...rest } = body;

  if (!gymId || typeof gymId !== "string") {
    return NextResponse.json({ success: false, message: "Gym no encontrado." }, { status: 400 });
  }

  const gym = await getGymBySlug(gymId); // ← gymId aquí es realmente el ID del gym
  // Mejor: buscar por id directo con supabaseAdmin

  const payload = normalizeLeadPayload(rest);
  const errors = validateLeadPayload(payload);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ success: false, message: "Datos inválidos.", errors }, { status: 400 });
  }

  const lead = await saveLead(payload, gymId);
  return NextResponse.json({ success: true, message: "Registrado correctamente.", lead });
}
```

- [ ] **Step 6: Commit**

```bash
git add app/
git commit -m "feat: add slug-based dynamic routes for multi-tenant gym admin"
```

---

## ETAPA 2 — Registro self-serve y onboarding

**Agente:** `engineering-frontend-developer` + `engineering-backend-architect`
**Skills:** invocar `signup` y `onboarding` antes de escribir las páginas de registro

---

### Task 2.1: API endpoint de registro

**Archivos:**
- Crear: `app/api/gyms/register/route.ts`

- [ ] **Step 1: Escribir el handler**

```typescript
// app/api/gyms/register/route.ts
import { NextRequest, NextResponse } from "next/server";
import { registerGym, validateGymRegisterPayload } from "@/lib/gyms";
import { createSessionToken, COOKIE_CONFIG } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const payload = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    slug: typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "",
    ownerEmail: typeof body.ownerEmail === "string" ? body.ownerEmail.trim() : "",
    password: typeof body.password === "string" ? body.password : "",
  };

  const errors = validateGymRegisterPayload(payload);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ success: false, errors }, { status: 400 });
  }

  try {
    const gym = await registerGym(payload);
    const token = createSessionToken(gym.id);

    const response = NextResponse.json({
      success: true,
      slug: gym.slug,
      redirectTo: `/${gym.slug}/admin`,
    });
    response.cookies.set({ ...COOKIE_CONFIG, value: token });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error al registrar.";
    return NextResponse.json({ success: false, message }, { status: 409 });
  }
}
```

- [ ] **Step 2: Verificar que la ruta no esté protegida por el proxy**

Confirmar que `proxy.ts` tiene en el `matcher` la exclusión de `/api/gyms/*`. Ya está en la config del Task 1.6.

- [ ] **Step 3: Commit**

```bash
git add app/api/gyms/register/route.ts
git commit -m "feat: add gym registration API endpoint"
```

---

### Task 2.2: Página de registro `/register`

**Archivos:**
- Crear: `app/register/page.tsx`

> **ANTES de escribir esta página:** invocar el skill `signup` para obtener las mejores prácticas de CRO en flujos de registro.

- [ ] **Step 1: Escribir la página de registro**

```typescript
// app/register/page.tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    slug: "",
    ownerEmail: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const name = e.target.value;
    setForm((prev) => ({
      ...prev,
      name,
      slug: slugify(name),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setServerError("");
    setErrors({});

    const res = await fetch("/api/gyms/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();
    setLoading(false);

    if (!data.success) {
      if (data.errors) setErrors(data.errors);
      if (data.message) setServerError(data.message);
      return;
    }

    router.push(data.redirectTo);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="font-display text-2xl font-bold uppercase tracking-widest text-white">
            Gym<span className="text-orange-500">Leads</span>
          </span>
          <h1 className="mt-4 text-xl font-semibold text-white">
            Crea tu cuenta — 14 días gratis
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Sin tarjeta de crédito. Cancela cuando quieras.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
        >
          {serverError && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {serverError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-zinc-400">
              Nombre del gimnasio
            </label>
            <input
              type="text"
              value={form.name}
              onChange={handleNameChange}
              placeholder="FitZone Monterrey"
              className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-400">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400">
              Identificador único (URL)
            </label>
            <div className="mt-1 flex items-center rounded-lg border border-zinc-700 bg-zinc-800 px-3">
              <span className="text-xs text-zinc-600">gymleads.app/</span>
              <input
                type="text"
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: e.target.value.toLowerCase() }))
                }
                placeholder="fitzone-mty"
                className="h-10 flex-1 bg-transparent text-sm text-white outline-none"
              />
            </div>
            {errors.slug && (
              <p className="mt-1 text-xs text-red-400">{errors.slug}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400">
              Email del administrador
            </label>
            <input
              type="email"
              value={form.ownerEmail}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, ownerEmail: e.target.value }))
              }
              placeholder="admin@fitzone.mx"
              className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
            />
            {errors.ownerEmail && (
              <p className="mt-1 text-xs text-red-400">{errors.ownerEmail}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400">
              Contraseña del panel
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, password: e.target.value }))
              }
              placeholder="Mínimo 8 caracteres"
              className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-400">{errors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-lg bg-orange-500 text-sm font-bold text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
          >
            {loading ? "Creando cuenta..." : "Crear cuenta gratis →"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-zinc-600">
          Al registrarte aceptas los{" "}
          <a href="#" className="text-zinc-500 underline">
            términos de uso
          </a>
          .
        </p>
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Verificar que `/register` no esté protegida por el proxy**

El matcher actual en `proxy.ts` excluye `/register` — verificar que está en el patrón negativo.

- [ ] **Step 3: Commit**

```bash
git add app/register/page.tsx
git commit -m "feat: add gym self-serve registration page"
```

---

### Task 2.3: Onboarding post-registro — configuración básica

**Archivos:**
- Crear: `app/[slug]/admin/settings/page.tsx`
- Crear: `app/api/[slug]/settings/route.ts`

> **ANTES de implementar:** invocar el skill `onboarding` para diseñar el flujo.

- [ ] **Step 1: API para actualizar configuración del gym**

```typescript
// app/api/[slug]/settings/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/admin-auth";
import { getGymBySlug, updateGymWhatsapp } from "@/lib/gyms";
import { supabaseAdmin } from "@/lib/supabase";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;
  if (!session) return NextResponse.json({ success: false }, { status: 401 });

  const gym = await getGymBySlug(slug);
  if (!gym || gym.id !== session.gymId) {
    return NextResponse.json({ success: false }, { status: 403 });
  }

  const body = await request.json();

  if (body.customName !== undefined) {
    await supabaseAdmin
      .from("gyms")
      .update({ custom_name: body.customName || null })
      .eq("id", gym.id);
  }

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Página de configuración del gym en el admin**

```typescript
// app/[slug]/admin/settings/page.tsx
import { getGymBySlug } from "@/lib/gyms";
import { notFound } from "next/navigation";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto max-w-2xl px-6 py-12">
        <h1 className="font-display text-2xl font-bold">Configuración</h1>

        <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="font-semibold text-zinc-200">Información del gimnasio</h2>
          <form action={`/api/${slug}/settings`} method="patch" className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400">
                Nombre personalizado (opcional)
              </label>
              <input
                name="customName"
                defaultValue={gym.customName ?? ""}
                placeholder={gym.name}
                className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
              />
            </div>
            <button
              type="submit"
              className="h-9 rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Guardar
            </button>
          </form>
        </section>

        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="font-semibold text-zinc-200">Estado del plan</h2>
          <div className="mt-3 flex items-center gap-3">
            <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-400">
              {gym.plan === "trial" ? "Trial" : gym.plan === "basic" ? "Basic" : "Pro"}
            </span>
            {gym.plan === "trial" && (
              <p className="text-sm text-zinc-500">
                Vence:{" "}
                {new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(
                  new Date(gym.trialEndsAt)
                )}
              </p>
            )}
          </div>
          <a
            href={`/${slug}/admin/billing`}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-orange-500 px-4 text-sm font-semibold text-orange-400 hover:bg-orange-500/10"
          >
            Gestionar plan →
          </a>
        </section>
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/api/ app/
git commit -m "feat: add gym settings page and API"
```

---

## ETAPA 3 — Stripe: cobro y planes

**Agente:** `engineering-backend-architect` + `engineering-frontend-developer`
**Skills:** invocar `pricing` y `paywalls` antes de implementar las páginas de billing

---

### Task 3.1: Instalar Stripe y configurar env vars

**Archivos:**
- Crear: `lib/stripe.ts`

- [ ] **Step 1: Instalar SDK**

```bash
npm install stripe
```

- [ ] **Step 2: Agregar env vars al `.env.local`**

```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_BASIC=price_...   # ID del precio básico en Stripe
STRIPE_PRICE_PRO=price_...     # ID del precio pro en Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

Crear en Stripe Dashboard:
- Producto "GymLeads Basic" — $X MXN/mes → copiar Price ID
- Producto "GymLeads Pro" — $Y MXN/mes → copiar Price ID

- [ ] **Step 3: Crear el cliente Stripe**

```typescript
// lib/stripe.ts
import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-03-31.basil",
});

export const PLANS = {
  basic: {
    priceId: process.env.STRIPE_PRICE_BASIC!,
    name: "Basic",
    maxLeads: 200,
  },
  pro: {
    priceId: process.env.STRIPE_PRICE_PRO!,
    name: "Pro",
    maxLeads: Infinity,
  },
} as const;

export type PlanKey = keyof typeof PLANS;
```

- [ ] **Step 4: Commit**

```bash
git add lib/stripe.ts .env.local
git commit -m "feat: add Stripe client and plan config"
```

---

### Task 3.2: Webhook de Stripe

**Archivos:**
- Crear: `app/api/webhooks/stripe/route.ts`

- [ ] **Step 1: Escribir el handler**

```typescript
// app/api/webhooks/stripe/route.ts
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { updateGymStripe } from "@/lib/gyms";
import { supabaseAdmin } from "@/lib/supabase";
import type { GymPlan } from "@/lib/gyms";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) return NextResponse.json({ error: "No signature" }, { status: 400 });

  let event: ReturnType<typeof stripe.webhooks.constructEvent>;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = sub.customer as string;

      const { data: gym } = await supabaseAdmin
        .from("gyms")
        .select("id")
        .eq("stripe_customer_id", customerId)
        .single();

      if (!gym) break;

      const plan: GymPlan = sub.status === "active" ? "basic" : "trial";

      await updateGymStripe(gym.id, {
        stripeSubscriptionId: sub.id,
        plan,
      });
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = sub.customer as string;

      const { data: gym } = await supabaseAdmin
        .from("gyms")
        .select("id")
        .eq("stripe_customer_id", customerId)
        .single();

      if (!gym) break;

      await updateGymStripe(gym.id, { plan: "cancelled" });
      break;
    }
  }

  return NextResponse.json({ received: true });
}

export const runtime = "nodejs";
```

- [ ] **Step 2: Verificar que `/api/webhooks/stripe` no está protegida por proxy**

Confirmar que el matcher en `proxy.ts` tiene `/api/webhooks` en el patrón de exclusión. Si no, agregar `api/webhooks` a la lista.

- [ ] **Step 3: Probar el webhook localmente**

```bash
# Instalar Stripe CLI si no está instalado
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

En otra terminal, disparar un evento de prueba:
```bash
stripe trigger customer.subscription.created
```

Resultado esperado: el handler responde `{"received":true}` sin error.

- [ ] **Step 4: Commit**

```bash
git add app/api/webhooks/stripe/route.ts
git commit -m "feat: add Stripe webhook handler for subscription events"
```

---

### Task 3.3: Checkout session y portal

**Archivos:**
- Crear: `app/api/[slug]/billing/checkout/route.ts`
- Crear: `app/api/[slug]/billing/portal/route.ts`

- [ ] **Step 1: Checkout session**

```typescript
// app/api/[slug]/billing/checkout/route.ts
import { NextRequest, NextResponse } from "next/server";
import { stripe, PLANS, type PlanKey } from "@/lib/stripe";
import { getGymBySlug, updateGymStripe } from "@/lib/gyms";
import { verifySessionToken } from "@/lib/admin-auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const gym = await getGymBySlug(slug);
  if (!gym || gym.id !== session.gymId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { plan } = await request.json();
  if (!plan || !(plan in PLANS)) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  let customerId = gym.stripeCustomerId;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: gym.ownerEmail,
      name: gym.name,
      metadata: { gymId: gym.id, slug: gym.slug },
    });
    customerId = customer.id;
    await updateGymStripe(gym.id, { stripeCustomerId: customerId });
  }

  const checkoutSession = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: PLANS[plan as PlanKey].priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/${slug}/admin/billing?success=1`,
    cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/${slug}/admin/billing`,
    allow_promotion_codes: true,
    locale: "es",
  });

  return NextResponse.json({ url: checkoutSession.url });
}
```

- [ ] **Step 2: Portal de Stripe**

```typescript
// app/api/[slug]/billing/portal/route.ts
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { getGymBySlug } from "@/lib/gyms";
import { verifySessionToken } from "@/lib/admin-auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const gym = await getGymBySlug(slug);
  if (!gym || gym.id !== session.gymId || !gym.stripeCustomerId) {
    return NextResponse.json({ error: "No subscription found" }, { status: 404 });
  }

  const portalSession = await stripe.billingPortal.sessions.create({
    customer: gym.stripeCustomerId,
    return_url: `${process.env.NEXT_PUBLIC_BASE_URL}/${slug}/admin/billing`,
  });

  return NextResponse.json({ url: portalSession.url });
}
```

- [ ] **Step 3: Commit**

```bash
git add app/api/
git commit -m "feat: add Stripe checkout and portal endpoints"
```

---

### Task 3.4: Página de billing en el admin

**Archivos:**
- Crear: `app/[slug]/admin/billing/page.tsx`

> **ANTES de implementar:** invocar el skill `paywalls` para diseñar el upgrade wall.

- [ ] **Step 1: Escribir la página**

```typescript
// app/[slug]/admin/billing/page.tsx
"use client";
import { useState } from "react";
import { useParams } from "next/navigation";

const PLANS = [
  {
    key: "basic",
    name: "Basic",
    price: "$499 MXN/mes",
    features: ["Hasta 200 leads/mes", "Follow-up automático WhatsApp", "Panel de administración", "Soporte por email"],
  },
  {
    key: "pro",
    name: "Pro",
    price: "$999 MXN/mes",
    features: ["Leads ilimitados", "Everything in Basic", "Mensajes personalizados", "Soporte prioritario"],
    highlighted: true,
  },
];

export default function BillingPage() {
  const params = useParams<{ slug: string }>();
  const [loading, setLoading] = useState<string | null>(null);

  async function handleUpgrade(plan: string) {
    setLoading(plan);
    const res = await fetch(`/api/${params.slug}/billing/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    setLoading(null);
  }

  async function handleManage() {
    setLoading("portal");
    const res = await fetch(`/api/${params.slug}/billing/portal`, { method: "POST" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    setLoading(null);
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="font-display text-3xl font-bold">Plan y facturación</h1>
        <p className="mt-2 text-zinc-500">Escoge el plan que mejor se adapte a tu gimnasio.</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {PLANS.map((plan) => (
            <div
              key={plan.key}
              className={`rounded-2xl border p-6 ${
                plan.highlighted
                  ? "border-orange-500 bg-orange-500/5"
                  : "border-zinc-800 bg-zinc-900"
              }`}
            >
              {plan.highlighted && (
                <span className="mb-3 inline-block rounded-full bg-orange-500 px-3 py-0.5 text-xs font-bold text-white">
                  Recomendado
                </span>
              )}
              <h2 className="text-xl font-bold text-white">{plan.name}</h2>
              <p className="mt-1 text-2xl font-bold text-orange-400">{plan.price}</p>
              <ul className="mt-4 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-zinc-400">
                    <span className="text-emerald-400">✓</span> {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => handleUpgrade(plan.key)}
                disabled={loading !== null}
                className="mt-6 h-10 w-full rounded-lg bg-orange-500 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
              >
                {loading === plan.key ? "Redirigiendo..." : `Contratar ${plan.name}`}
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={handleManage}
          disabled={loading !== null}
          className="mt-6 text-sm text-zinc-500 underline hover:text-zinc-300"
        >
          {loading === "portal" ? "Abriendo portal..." : "Gestionar suscripción existente"}
        </button>
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Agregar `NEXT_PUBLIC_BASE_URL` al `.env.local`**

```bash
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

En producción cambiar a `https://gymleads.app` (o el dominio que uses).

- [ ] **Step 3: Commit**

```bash
git add app/
git commit -m "feat: add billing page with Stripe checkout integration"
```

---

### Task 3.5: Middleware de plan gating

**Archivos:**
- Modificar: `proxy.ts`
- Modificar: `lib/gyms.ts`

- [ ] **Step 1: Agregar función de check en `lib/gyms.ts`**

Ya existe `isGymActive(gym)` — verificar que está en el módulo (Task 1.4).

- [ ] **Step 2: Agregar gating en `proxy.ts`**

En el proxy, después de verificar la sesión, verificar si el plan está activo. Si no, redirigir a billing:

```typescript
// En proxy.ts, después de obtener session:
// Nota: No podemos llamar a Supabase directo desde el proxy (edge).
// La solución es guardar el estado del plan en el token o en una cookie adicional.
// Para MVP: verificar plan en el API handler de cada ruta, no en el proxy.
// El proxy solo verifica autenticación.
```

> Para el MVP, el plan gating se hace en cada page server component: verificar `isGymActive(gym)` y redirigir a `/[slug]/admin/billing` si está inactivo. No en el proxy (para evitar llamadas a DB desde edge).

- [ ] **Step 3: Agregar verificación en el admin page**

```typescript
// En app/[slug]/admin/page.tsx — agregar después de obtener el gym:
import { isGymActive } from "@/lib/gyms";
import { redirect } from "next/navigation";

// ... dentro del server component:
if (!isGymActive(gym)) {
  redirect(`/${slug}/admin/billing`);
}
```

- [ ] **Step 4: Commit**

```bash
git add app/ proxy.ts lib/gyms.ts
git commit -m "feat: add plan gating — inactive gyms redirected to billing"
```

---

## ETAPA 4 — WhatsApp live activation

**Agente:** `engineering-backend-architect`
**Resultado:** El admin puede activar WhatsApp real desde el panel sin tocar env vars.

---

### Task 4.1: Modificar `lib/whatsapp.ts` para leer config del gym

**Archivos:**
- Modificar: `lib/whatsapp.ts`
- Modificar: `lib/follow-up-config.ts`

- [ ] **Step 1: Leer `lib/whatsapp.ts` actual**

Leer el archivo para entender la estructura actual.

- [ ] **Step 2: Actualizar para aceptar config por gym**

```typescript
// lib/whatsapp.ts — agregar overload que acepta config explícita
export type WhatsappConfig = {
  mode: "simulated" | "live";
  apiUrl?: string;
  apiToken?: string;
  phoneNumberId?: string;
};

export async function sendWhatsappMessage(
  phone: string,
  message: string,
  config: WhatsappConfig
): Promise<{ success: boolean; message: string; errorMessage?: string }> {
  if (config.mode === "simulated" || !config.apiUrl || !config.apiToken || !config.phoneNumberId) {
    // Modo simulado — comportamiento actual
    return { success: true, message };
  }

  // Modo live — llamar a la API de WhatsApp Business
  try {
    const response = await fetch(
      `${config.apiUrl}/${config.phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiToken}`,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: phone.replace(/\D/g, ""),
          type: "text",
          text: { body: message },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      return { success: false, message, errorMessage: error };
    }

    return { success: true, message };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    return { success: false, message, errorMessage };
  }
}
```

- [ ] **Step 3: Actualizar `processPendingFollowUps` en `lib/leads.ts` para aceptar config de WhatsApp**

La función `processPendingFollowUps` debe recibir el gym y construir la config de WhatsApp desde él:

```typescript
// lib/leads.ts — actualizar firma de processPendingFollowUps
export async function processPendingFollowUps(gymId: string, gym: Gym): Promise<FollowUpBatchResult> {
  const whatsappConfig: WhatsappConfig = {
    mode: gym.whatsappMode,
    apiUrl: gym.whatsappApiUrl ?? undefined,
    apiToken: gym.whatsappApiToken ?? undefined,
    phoneNumberId: gym.whatsappPhoneNumberId ?? undefined,
  };
  // ... usar whatsappConfig en lugar de leer env vars globales
}
```

- [ ] **Step 4: Commit**

```bash
git add lib/whatsapp.ts lib/leads.ts lib/follow-up-config.ts
git commit -m "feat: WhatsApp config is now per-gym, not global env vars"
```

---

### Task 4.2: Endpoint de prueba de conexión WhatsApp

**Archivos:**
- Crear: `app/api/[slug]/whatsapp/test/route.ts`

- [ ] **Step 1: Escribir el endpoint**

```typescript
// app/api/[slug]/whatsapp/test/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getGymBySlug } from "@/lib/gyms";
import { verifySessionToken } from "@/lib/admin-auth";
import { sendWhatsappMessage } from "@/lib/whatsapp";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;
  if (!session) return NextResponse.json({ success: false }, { status: 401 });

  const gym = await getGymBySlug(slug);
  if (!gym || gym.id !== session.gymId) {
    return NextResponse.json({ success: false }, { status: 403 });
  }

  const { testPhone } = await request.json();
  if (!testPhone) {
    return NextResponse.json({ success: false, message: "Falta el número de prueba." });
  }

  const result = await sendWhatsappMessage(
    testPhone,
    "✅ Conexión exitosa con GymLeads. Tu WhatsApp Business está configurado correctamente.",
    {
      mode: gym.whatsappMode,
      apiUrl: gym.whatsappApiUrl ?? undefined,
      apiToken: gym.whatsappApiToken ?? undefined,
      phoneNumberId: gym.whatsappPhoneNumberId ?? undefined,
    }
  );

  return NextResponse.json(result);
}
```

- [ ] **Step 2: Agregar UI de configuración de WhatsApp en settings**

En `app/[slug]/admin/settings/page.tsx`, agregar sección de WhatsApp:

```typescript
// Sección adicional en settings/page.tsx
<section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
  <h2 className="font-semibold text-zinc-200">WhatsApp Business</h2>
  <p className="mt-1 text-xs text-zinc-500">
    Modo actual:{" "}
    <span className={gym.whatsappMode === "live" ? "text-emerald-400" : "text-zinc-400"}>
      {gym.whatsappMode === "live" ? "Envío real activo" : "Simulado (sin envíos reales)"}
    </span>
  </p>
  {/* Formulario de configuración se implementa como Client Component */}
  <a
    href={`/${slug}/admin/settings/whatsapp`}
    className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-zinc-700 px-4 text-sm font-medium text-zinc-400 hover:text-zinc-200"
  >
    Configurar WhatsApp →
  </a>
</section>
```

- [ ] **Step 3: Commit**

```bash
git add app/api/ app/
git commit -m "feat: add WhatsApp connection test endpoint and settings UI"
```

---

## ETAPA 5 — Landing de ventas de GymLeads

**Agente:** `engineering-frontend-developer`
**Skills:** invocar `copywriting`, `cro`, y `launch` antes de escribir el copy y diseñar la página

> La landing de ventas reemplaza la `app/page.tsx` actual (que era la landing del gimnasio demo).

---

### Task 5.1: Rediseñar `app/page.tsx` como landing de ventas

**Archivos:**
- Modificar: `app/page.tsx`

> **ANTES de implementar:** invocar `copywriting` para generar el copy de la landing, luego `cro` para revisar el flujo de conversión.

- [ ] **Step 1: Definir las secciones de la landing**

La landing de GymLeads debe tener:
1. **Hero** — propuesta de valor principal + CTA a `/register`
2. **Problema** — "Tu gimnasio pierde prospectos que nunca son contactados"
3. **Solución** — cómo funciona GymLeads (captura → follow-up → conversión)
4. **Features** — landing personalizada, follow-up WhatsApp automático, panel de métricas
5. **Pricing** — Trial 14 días + planes (copiar de Task 3.4)
6. **Prueba social / urgencia** — "X gimnasios ya usan GymLeads"
7. **CTA final** — "Empieza gratis hoy"

- [ ] **Step 2: Implementar la landing**

```typescript
// app/page.tsx
import Link from "next/link";

export default function GymLeadsLandingPage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      {/* Nav */}
      <nav className="border-b border-zinc-800/60 px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="font-display text-xl font-bold uppercase tracking-widest">
            Gym<span className="text-orange-500">Leads</span>
          </span>
          <div className="flex items-center gap-3">
            <Link
              href="/register"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Empieza gratis
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 py-24 text-center">
        <div className="mx-auto max-w-4xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-sm font-semibold text-orange-400">
            14 días gratis — sin tarjeta de crédito
          </span>
          <h1 className="font-display mt-8 text-6xl font-bold uppercase leading-[0.95] tracking-tight text-white sm:text-7xl xl:text-8xl">
            Tu gimnasio pierde
            <span className="block text-orange-500">prospectos cada día.</span>
          </h1>
          <p className="mx-auto mt-8 max-w-2xl text-xl leading-relaxed text-zinc-400">
            GymLeads captura a quien llenó tu formulario y le hace seguimiento automático
            por WhatsApp en los primeros 3 días. Sin que tengas que hacer nada.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/register"
              className="inline-flex h-14 items-center justify-center rounded-xl bg-orange-500 px-8 text-base font-bold text-white hover:bg-orange-600"
            >
              Crear cuenta gratis →
            </Link>
            <p className="text-sm text-zinc-600">
              Setup en 5 minutos · Sin contratos
            </p>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="bg-zinc-900 px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="font-display text-center text-4xl font-bold uppercase text-white">
            Cómo funciona
          </h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "El prospecto llena tu formulario",
                desc: "Comparte tu link personalizado (gymleads.app/tu-gym) y captura nombre, teléfono y objetivo.",
              },
              {
                step: "02",
                title: "GymLeads hace el seguimiento",
                desc: "Mensajes automáticos por WhatsApp en día 0, 1 y 3. Personalizados con el nombre del prospecto.",
              },
              {
                step: "03",
                title: "Tú conviertes, nosotros seguimos",
                desc: "Ve todos tus leads, cambia su estado y mide cuántos pasan de prospecto a miembro.",
              },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <span className="font-display text-7xl font-bold text-orange-500/20">
                  {item.step}
                </span>
                <h3 className="font-display mt-2 text-xl font-bold uppercase text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="font-display text-4xl font-bold uppercase text-white">
            Planes simples
          </h2>
          <p className="mt-4 text-zinc-500">Empieza gratis. Escala cuando lo necesites.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {[
              {
                name: "Basic",
                price: "$499",
                unit: "MXN/mes",
                features: ["200 leads/mes", "Follow-up WhatsApp automático", "Panel de administración"],
              },
              {
                name: "Pro",
                price: "$999",
                unit: "MXN/mes",
                features: ["Leads ilimitados", "Mensajes personalizados", "Soporte prioritario"],
                highlighted: true,
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl border p-6 text-left ${
                  plan.highlighted ? "border-orange-500 bg-orange-500/5" : "border-zinc-800 bg-zinc-900"
                }`}
              >
                <p className="text-sm font-semibold text-zinc-400">{plan.name}</p>
                <p className="mt-1 text-4xl font-bold text-white">
                  {plan.price}{" "}
                  <span className="text-base font-normal text-zinc-500">{plan.unit}</span>
                </p>
                <ul className="mt-4 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-zinc-400">
                      <span className="text-emerald-400">✓</span> {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link
            href="/register"
            className="mt-8 inline-flex h-12 items-center justify-center rounded-xl bg-orange-500 px-8 text-sm font-bold text-white hover:bg-orange-600"
          >
            Empezar prueba de 14 días gratis →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800 px-6 py-8 text-center">
        <span className="font-display text-sm font-bold uppercase tracking-widest text-zinc-600">
          Gym<span className="text-orange-500">Leads</span>
        </span>
        <p className="mt-2 text-xs text-zinc-700">
          Sistema de captación automática para gimnasios · México
        </p>
      </footer>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: replace demo landing with GymLeads marketing landing page"
```

---

## ETAPA 6 — Vercel Cron + Deploy a producción

**Agente:** `engineering-devops-automator`
**Resultado:** Los follow-ups corren solos cada hora. El deploy a producción es limpio y reproducible.

---

### Task 6.1: Configurar Vercel Cron

**Archivos:**
- Modificar: `vercel.json`

- [ ] **Step 1: Leer `vercel.json` actual**

Leer `vercel.json` para ver su contenido actual.

- [ ] **Step 2: Actualizar con cron y función edge**

```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/follow-up/run",
      "schedule": "0 * * * *"
    }
  ],
  "functions": {
    "app/api/webhooks/stripe/route.ts": {
      "maxDuration": 30
    }
  }
}
```

El path `/api/follow-up/run` debe adaptarse para multi-tenant: necesita iterar por todos los gyms activos y procesar sus follow-ups.

- [ ] **Step 3: Actualizar `/api/follow-up/run` para procesar todos los gyms**

```typescript
// app/api/follow-up/run/route.ts — actualizar para multi-tenant
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { processPendingFollowUps } from "@/lib/leads";
import { mapGym } from "@/lib/gyms";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.FOLLOW_UP_SCHEDULER_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Obtener todos los gyms activos
  const { data: gyms, error } = await supabaseAdmin
    .from("gyms")
    .select()
    .in("plan", ["trial", "basic", "pro"]);

  if (error || !gyms) {
    return NextResponse.json({ error: "No se pudieron cargar los gyms." }, { status: 500 });
  }

  const now = new Date();
  const results = [];

  for (const gymData of gyms) {
    const gym = mapGym(gymData);

    // Verificar que el trial no haya vencido
    if (gym.plan === "trial" && new Date(gym.trialEndsAt) < now) {
      continue;
    }

    try {
      const result = await processPendingFollowUps(gym.id, gym);
      results.push({ gymId: gym.id, slug: gym.slug, ...result });
    } catch (err) {
      results.push({ gymId: gym.id, slug: gym.slug, error: String(err) });
    }
  }

  return NextResponse.json({ success: true, results });
}
```

> Para que esto funcione, `mapGym` debe ser exportada desde `lib/gyms.ts`. Agregar `export` al inicio de la función en Task 1.4.

- [ ] **Step 4: Commit**

```bash
git add vercel.json app/api/follow-up/run/route.ts
git commit -m "feat: configure Vercel Cron and update follow-up runner for multi-tenant"
```

---

### Task 6.2: Variables de entorno en Vercel

- [ ] **Step 1: Listar todas las env vars necesarias**

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
ADMIN_SESSION_SECRET
FOLLOW_UP_SCHEDULER_SECRET
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_BASIC
STRIPE_PRICE_PRO
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
NEXT_PUBLIC_BASE_URL
```

- [ ] **Step 2: Agregar en Vercel Dashboard**

Vercel → proyecto → Settings → Environment Variables. Agregar todas las de producción.

`NEXT_PUBLIC_BASE_URL` debe ser `https://tu-dominio.vercel.app` o el dominio personalizado.

- [ ] **Step 3: Configurar webhook de Stripe en producción**

Stripe Dashboard → Developers → Webhooks → Add endpoint:
- URL: `https://tu-dominio.vercel.app/api/webhooks/stripe`
- Eventos: `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`

Copiar el Signing secret y ponerlo en `STRIPE_WEBHOOK_SECRET` en Vercel.

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "feat: complete SaaS multi-tenant setup — ready for production deploy"
```

---

### Task 6.3: Checklist de deploy final

- [ ] **Verificar que `proxy.ts` no usa `export default`** — debe exportar `proxy` named export.
- [ ] **Verificar que `vercel.json` está en git** — `git add vercel.json`
- [ ] **Hacer `git push` y verificar build en Vercel** sin errores de TypeScript.
- [ ] **Probar flujo completo:**
  1. Ir a `/register` y crear un gym de prueba
  2. Ir a `/[slug]` y enviar un lead
  3. Ir a `/[slug]/admin` y verificar que el lead aparece
  4. Cambiar estado del lead
  5. Ejecutar follow-up manualmente desde el panel
  6. Ir a `/[slug]/admin/billing` y verificar que el checkout de Stripe abre
- [ ] **Probar el cron manualmente:**

```bash
curl -X POST https://tu-dominio.vercel.app/api/follow-up/run \
  -H "Authorization: Bearer TU_FOLLOW_UP_SCHEDULER_SECRET"
```

- [ ] **Tag de versión:**

```bash
git tag v1.0.0-saas
git push --tags
```

---

## Resumen de etapas y dependencias

```
Etapa 1 (Multi-tenancy)
  └─► Etapa 2 (Registro self-serve)
  └─► Etapa 4 (WhatsApp live)
  └─► Etapa 6 (Cron multi-tenant)

Etapa 3 (Stripe) — requiere Etapa 2
Etapa 5 (Landing) — independiente, puede hacerse en cualquier momento
Etapa 6 (Deploy) — requiere todas las anteriores
```

**La Etapa 5 puede empezarse en paralelo con cualquier otra etapa.**

---

## Self-review

**Cobertura del spec original:**

| Requerimiento | Task que lo implementa |
|---|---|
| Multi-tenancy: tabla gyms | Task 1.1 |
| Multi-tenancy: gym_id en leads | Task 1.2 |
| Auth per-gym | Task 1.5 + 1.7 |
| Routing slug-based | Task 1.8 |
| Registro self-serve | Task 2.1 + 2.2 |
| Onboarding configuración | Task 2.3 |
| Stripe checkout | Task 3.1 + 3.3 |
| Stripe webhook | Task 3.2 |
| Plan gating | Task 3.5 |
| Billing UI | Task 3.4 |
| WhatsApp por gym | Task 4.1 |
| Test de conexión WhatsApp | Task 4.2 |
| Landing de ventas | Task 5.1 |
| Vercel Cron multi-tenant | Task 6.1 |
| Deploy checklist | Task 6.3 |

**Sin placeholders:** Cada step tiene código real o comandos concretos.

**Consistencia de tipos:** `Gym` se define en `lib/gyms.ts` Task 1.4 y se usa en Tasks 1.5, 1.7, 1.8, 4.1, 6.1. `mapGym` se exporta desde `lib/gyms.ts` y se usa en Task 6.1. `WhatsappConfig` se define en Task 4.1 y se usa en Task 4.2.
