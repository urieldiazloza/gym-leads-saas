import { notFound } from "next/navigation";

import { getGymBySlug } from "@/lib/gyms";

const planLabels: Record<string, string> = {
  trial: "Trial",
  basic: "Basic",
  pro: "Pro",
  cancelled: "Cancelado",
};

const planDescriptions: Record<string, string> = {
  trial: "Cuenta de prueba activa para validar captacion y seguimiento.",
  basic: "Plan base para gimnasios que quieren operar su captacion comercial.",
  pro: "Plan avanzado para automatizacion y reportes comerciales.",
  cancelled: "La cuenta no tiene una suscripcion activa.",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(
    new Date(value),
  );
}

function getTrialStatus(trialEndsAt: string) {
  const now = new Date();
  const trialEnd = new Date(trialEndsAt);
  const diffMs = trialEnd.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));

  if (daysLeft <= 0) {
    return "Trial vencido";
  }

  if (daysLeft === 1) {
    return "1 dia restante";
  }

  return `${daysLeft} dias restantes`;
}

export default async function BillingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const hasStripeSubscription = Boolean(gym.stripeSubscriptionId);
  const planLabel = planLabels[gym.plan] ?? gym.plan;

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-4xl">
        <div className="border-b border-white/[0.05] pb-5">
          <h1 className="font-display text-2xl font-bold text-white">
            Billing
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Plan, suscripcion y estado comercial de {gym.customName ?? gym.name}
          </p>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
            <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
              <h2 className="text-sm font-semibold text-white">Plan actual</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Estado usado para habilitar o pausar el panel del gimnasio
              </p>
            </div>
            <div className="px-5 py-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-md bg-orange-500/10 px-2.5 py-1 text-xs font-bold text-orange-400">
                  {planLabel}
                </span>
                <span
                  className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                    hasStripeSubscription
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-amber-500/10 text-amber-400"
                  }`}
                >
                  {hasStripeSubscription ? "Stripe conectado" : "Billing manual"}
                </span>
              </div>

              <p className="mt-4 text-sm leading-6 text-zinc-400">
                {planDescriptions[gym.plan] ?? planDescriptions.trial}
              </p>

              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-white/[0.03] px-4 py-3 ring-1 ring-inset ring-white/[0.05]">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                    Fin del trial
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-200">
                    {formatDate(gym.trialEndsAt)}
                  </dd>
                  <dd className="mt-1 text-xs text-zinc-500">
                    {getTrialStatus(gym.trialEndsAt)}
                  </dd>
                </div>

                <div className="rounded-lg bg-white/[0.03] px-4 py-3 ring-1 ring-inset ring-white/[0.05]">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                    Suscripcion
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-200">
                    {gym.stripeSubscriptionId ?? "Pendiente"}
                  </dd>
                  <dd className="mt-1 text-xs text-zinc-500">
                    {gym.stripeCustomerId
                      ? `Cliente: ${gym.stripeCustomerId}`
                      : "Stripe se integrara en la siguiente fase de billing."}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <aside className="overflow-hidden rounded-xl ring-1 ring-inset ring-orange-500/20">
            <div className="border-b border-orange-500/10 bg-orange-500/[0.03] px-5 py-4">
              <h2 className="text-sm font-semibold text-orange-300">
                Siguiente paso
              </h2>
              <p className="mt-0.5 text-xs text-orange-300/60">
                Preparado para Stripe Checkout
              </p>
            </div>
            <div className="space-y-4 px-5 py-5">
              <p className="text-sm leading-6 text-zinc-400">
                Esta pantalla evita que los gimnasios con trial vencido caigan
                en una ruta rota. El cobro automatico se conectara aqui con
                checkout, portal y webhooks de Stripe.
              </p>
              <div className="rounded-lg bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.06]">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Pendiente de implementar
                </p>
                <ul className="mt-3 space-y-2 text-sm text-zinc-400">
                  <li>Stripe checkout para Basic y Pro</li>
                  <li>Portal de cliente para cambiar tarjeta o cancelar</li>
                  <li>Webhooks para sincronizar plan activo</li>
                  <li>Limites por plan y uso mensual</li>
                </ul>
              </div>
              <a
                href={`/${slug}/admin/settings`}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-white/[0.08] px-4 text-sm font-semibold text-zinc-300 transition-colors hover:bg-white/[0.04]"
              >
                Volver a configuracion
              </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
