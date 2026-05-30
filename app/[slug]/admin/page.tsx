import Link from "next/link";
import { notFound } from "next/navigation";
import { redirect } from "next/navigation";

import { FollowUpRunner } from "@/app/[slug]/admin/follow-up-runner";
import { LeadStatusSelect } from "@/app/[slug]/admin/lead-status-select";
import { getGymBySlug, isGymActive } from "@/lib/gyms";
import {
  getAdminMetrics,
  getLeads,
  getRecentFollowUpLogs,
  isLeadStatus,
  leadStatuses,
  leadStatusLabels,
  type AdminMetrics,
  type FollowUpLog,
  type LeadStatus,
  type SavedLead,
} from "@/lib/leads";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatOptionalDate(value: string | null) {
  return value ? formatDate(value) : "—";
}

function getSearchValue(value: string | string[] | undefined) {
  if (typeof value === "string") return value.trim();
  return "";
}

const statusConfig: Record<LeadStatus, { badge: string; dot: string; row: string }> = {
  new: { badge: "bg-blue-500/10 text-blue-400 border-blue-500/20", dot: "bg-blue-400", row: "" },
  contacted: { badge: "bg-orange-500/10 text-orange-400 border-orange-500/20", dot: "bg-orange-400", row: "" },
  won: { badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", dot: "bg-emerald-400", row: "bg-emerald-500/[0.03]" },
  lost: { badge: "bg-zinc-700 text-zinc-400 border-zinc-600", dot: "bg-zinc-500", row: "opacity-60" },
};

function StatusBadge({ status }: { status: LeadStatus }) {
  const cfg = statusConfig[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {leadStatusLabels[status] ?? status}
    </span>
  );
}

function LeadInitials({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-xs font-bold text-orange-400" aria-hidden="true">
      {initials}
    </div>
  );
}

const metricCards: Array<{ key: keyof AdminMetrics; label: string; accent: string; bg: string; border: string }> = [
  { key: "newLeads", label: "Nuevos", accent: "text-blue-400", bg: "bg-blue-500/5", border: "border-blue-500/20" },
  { key: "contactedLeads", label: "Contactados", accent: "text-orange-400", bg: "bg-orange-500/5", border: "border-orange-500/20" },
  { key: "wonLeads", label: "Ganados", accent: "text-emerald-400", bg: "bg-emerald-500/5", border: "border-emerald-500/20" },
  { key: "lostLeads", label: "Perdidos", accent: "text-zinc-500", bg: "bg-zinc-800/40", border: "border-zinc-700/50" },
  { key: "pendingFollowUps", label: "Pendientes", accent: "text-amber-400", bg: "bg-amber-500/5", border: "border-amber-500/20" },
  { key: "followUpsSentToday", label: "Follow-ups hoy", accent: "text-violet-400", bg: "bg-violet-500/5", border: "border-violet-500/20" },
];

const followUpEventConfig: Record<string, { label: string; badge: string }> = {
  simulated_follow_up_sent: { label: "Simulado", badge: "bg-zinc-700 text-zinc-400" },
  whatsapp_message_sent: { label: "WhatsApp enviado", badge: "bg-emerald-500/10 text-emerald-400" },
  whatsapp_message_failed: { label: "Fallo", badge: "bg-red-500/10 text-red-400" },
};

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

  if (!isGymActive(gym)) {
    redirect(`/${slug}/admin/billing`);
  }

  const gymId = gym.id;
  const sp = await searchParams;
  const query = getSearchValue(sp.q);
  const rawStatus = getSearchValue(sp.status);
  const status = isLeadStatus(rawStatus) ? rawStatus : undefined;
  const hasFilters = Boolean(query || status);

  let leads: SavedLead[] = [];
  let followUpLogs: FollowUpLog[] = [];
  let metrics: AdminMetrics | null = null;
  let hasError = false;
  let hasLogError = false;
  let hasMetricsError = false;

  try {
    leads = await getLeads({ gymId, query, status });
  } catch {
    hasError = true;
  }

  try {
    followUpLogs = await getRecentFollowUpLogs(gymId);
  } catch {
    hasLogError = true;
  }

  try {
    metrics = await getAdminMetrics(gymId);
  } catch {
    hasMetricsError = true;
  }

  if (hasError) {
    return (
      <main className="min-h-screen bg-zinc-950 px-6 py-12">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-8">
            <h1 className="text-2xl font-semibold text-red-400">No se pudieron cargar los leads</h1>
            <p className="mt-3 text-sm text-red-400/70">Revisa la configuración de Supabase.</p>
          </div>
        </div>
      </main>
    );
  }

  const gymName = gym.customName ?? gym.name;

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <header className="border-b border-zinc-800 bg-zinc-900 px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5" />
              </svg>
            </div>
            <div>
              <span className="font-display text-xs font-bold uppercase tracking-widest text-orange-500">GymLeads</span>
              <p className="text-sm font-semibold text-zinc-200">{gymName}</p>
            </div>
          </div>
          <form action={`/api/${slug}/admin/logout`} method="post">
            <button
              type="submit"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 text-sm font-medium text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
            >
              Salir
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        {hasMetricsError ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-4 text-sm text-red-400">
            No se pudieron cargar las métricas.
          </div>
        ) : metrics ? (
          <section aria-label="Métricas generales">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
              {metricCards.map(({ key, label, accent, bg, border }) => (
                <div key={key} className={`rounded-2xl border ${border} ${bg} p-5`}>
                  <p className={`text-xs font-semibold uppercase tracking-wide text-zinc-500`}>{label}</p>
                  <p className={`mt-3 font-display text-4xl font-bold ${accent}`}>{metrics![key]}</p>
                  {key === "followUpsSentToday" && (
                    <p className="mt-1 text-xs text-zinc-600">Fallos: {metrics!.followUpsFailedToday}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
          <form className="flex flex-col gap-4 lg:flex-row lg:items-end" method="get">
            <div className="flex-1 space-y-1.5">
              <label htmlFor="q" className="text-sm font-medium text-zinc-400">Buscar por nombre o teléfono</label>
              <input
                id="q" name="q" type="search" defaultValue={query}
                placeholder="Ej. Ana o 5512"
                className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-orange-500"
              />
            </div>
            <div className="space-y-1.5 lg:w-48">
              <label htmlFor="status" className="text-sm font-medium text-zinc-400">Estado</label>
              <select
                id="status" name="status" defaultValue={status ?? ""}
                className="h-10 w-full cursor-pointer rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
              >
                <option value="">Todos los estados</option>
                {leadStatuses.map((opt) => (
                  <option key={opt} value={opt}>{leadStatusLabels[opt] ?? opt}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <button type="submit" className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600">
                Filtrar
              </button>
              <Link
                href={`/${slug}/admin`}
                className="inline-flex h-10 items-center rounded-lg border border-zinc-700 bg-zinc-800 px-4 text-sm font-medium text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
              >
                Limpiar
              </Link>
            </div>
          </form>
        </section>

        <FollowUpRunner slug={slug} />

        {leads.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900 px-8 py-16 text-center">
            <h2 className="text-lg font-semibold text-zinc-300">
              {hasFilters ? "Sin resultados" : "Aún no hay leads"}
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              {hasFilters ? "Prueba otra búsqueda o limpia los filtros." : "Cuando alguien envíe el formulario, aparecerá aquí."}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <h2 className="text-sm font-semibold text-zinc-200">
                Leads captados
                <span className="ml-2 rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-400">
                  {leads.length}
                </span>
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-900">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-zinc-600">
                    <th className="px-5 py-3">Prospecto</th>
                    <th className="px-5 py-3">Objetivo</th>
                    <th className="px-5 py-3">Horario</th>
                    <th className="px-5 py-3">Estado</th>
                    <th className="px-5 py-3">Seguimiento</th>
                    <th className="px-5 py-3">Prox. contacto</th>
                    <th className="px-5 py-3">Registrado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {leads.map((lead) => {
                    const rowClass = statusConfig[lead.status]?.row ?? "";
                    return (
                      <tr key={lead.id} className={`align-middle hover:bg-zinc-800/40 ${rowClass}`}>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <LeadInitials name={lead.name} />
                            <div className="min-w-0">
                              <p className="max-w-[140px] truncate font-semibold text-zinc-100">{lead.name}</p>
                              <a
                                href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`}
                                target="_blank" rel="noopener noreferrer"
                                className="mt-0.5 block text-xs font-medium text-orange-400 hover:underline"
                              >{lead.phone}</a>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[140px] px-5 py-4 text-zinc-400"><span className="block truncate">{lead.objective || "—"}</span></td>
                        <td className="whitespace-nowrap px-5 py-4 text-zinc-400">{lead.schedule || "—"}</td>
                        <td className="px-5 py-4">
                          <div className="space-y-2">
                            <StatusBadge status={lead.status} />
                            <LeadStatusSelect leadId={lead.id} initialStatus={lead.status} slug={slug} />
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-800">
                              <div className="h-full rounded-full bg-orange-500" style={{ width: `${((lead.followUpStep ?? 0) / 3) * 100}%` }} />
                            </div>
                            <span className="text-xs font-semibold text-zinc-500">{lead.followUpStep ?? 0}/3</span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-600">Ult: {formatOptionalDate(lead.lastContactedAt)}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-zinc-500">{formatOptionalDate(lead.nextFollowUpAt)}</td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-zinc-600">{formatDate(lead.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
          <div className="border-b border-zinc-800 px-5 py-4">
            <h2 className="text-sm font-semibold text-zinc-200">Historial de seguimientos</h2>
          </div>
          {hasLogError ? (
            <div className="m-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">No se pudo cargar el historial.</div>
          ) : followUpLogs.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-zinc-600">Aún no hay eventos de seguimiento.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-zinc-800">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-zinc-600">
                    <th className="px-5 py-3">Fecha</th>
                    <th className="px-5 py-3">Lead</th>
                    <th className="px-5 py-3">Paso</th>
                    <th className="px-5 py-3">Estado</th>
                    <th className="px-5 py-3">Mensaje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {followUpLogs.map((log: FollowUpLog) => {
                    const cfg = followUpEventConfig[log.eventType] ?? followUpEventConfig.simulated_follow_up_sent;
                    return (
                      <tr key={log.id} className="align-top hover:bg-zinc-800/40">
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-zinc-600">{formatDate(log.executedAt)}</td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-zinc-200">{log.leadName}</p>
                          <p className="mt-0.5 text-xs text-zinc-600">{log.leadPhone}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <span className="rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-400">Paso {log.stepProcessed}</span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.badge}`}>{cfg.label}</span>
                        </td>
                        <td className="max-w-sm px-5 py-4 text-xs text-zinc-500">
                          <p className="line-clamp-2">{log.message || "—"}</p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
