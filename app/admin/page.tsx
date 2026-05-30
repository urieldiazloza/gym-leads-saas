import Link from "next/link";

import { FollowUpRunner } from "@/app/admin/follow-up-runner";
import { LeadStatusSelect } from "@/app/admin/lead-status-select";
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

const statusConfig: Record<
  LeadStatus,
  { badge: string; dot: string; row: string }
> = {
  new: {
    badge: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    dot: "bg-blue-400",
    row: "",
  },
  contacted: {
    badge: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    dot: "bg-orange-400",
    row: "",
  },
  won: {
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    dot: "bg-emerald-400",
    row: "bg-emerald-500/[0.03]",
  },
  lost: {
    badge: "bg-zinc-700 text-zinc-400 border-zinc-600",
    dot: "bg-zinc-500",
    row: "opacity-60",
  },
};

function StatusBadge({ status }: { status: LeadStatus }) {
  const cfg = statusConfig[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {leadStatusLabels[status] ?? status}
    </span>
  );
}

function LeadInitials({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();
  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-xs font-bold text-orange-400"
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

const metricCards: Array<{
  key: keyof AdminMetrics;
  label: string;
  accent: string;
  bg: string;
  border: string;
  icon: React.ReactNode;
}> = [
  {
    key: "newLeads",
    label: "Nuevos",
    accent: "text-blue-400",
    bg: "bg-blue-500/5",
    border: "border-blue-500/20",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
      </svg>
    ),
  },
  {
    key: "contactedLeads",
    label: "Contactados",
    accent: "text-orange-400",
    bg: "bg-orange-500/5",
    border: "border-orange-500/20",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
      </svg>
    ),
  },
  {
    key: "wonLeads",
    label: "Ganados",
    accent: "text-emerald-400",
    bg: "bg-emerald-500/5",
    border: "border-emerald-500/20",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
      </svg>
    ),
  },
  {
    key: "lostLeads",
    label: "Perdidos",
    accent: "text-zinc-500",
    bg: "bg-zinc-800/40",
    border: "border-zinc-700/50",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
      </svg>
    ),
  },
  {
    key: "pendingFollowUps",
    label: "Pendientes",
    accent: "text-amber-400",
    bg: "bg-amber-500/5",
    border: "border-amber-500/20",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    ),
  },
  {
    key: "followUpsSentToday",
    label: "Follow-ups hoy",
    accent: "text-violet-400",
    bg: "bg-violet-500/5",
    border: "border-violet-500/20",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
      </svg>
    ),
  },
];

const followUpEventConfig: Record<
  string,
  { label: string; badge: string }
> = {
  simulated_follow_up_sent: {
    label: "Simulado",
    badge: "bg-zinc-700 text-zinc-400",
  },
  whatsapp_message_sent: {
    label: "WhatsApp enviado",
    badge: "bg-emerald-500/10 text-emerald-400",
  },
  whatsapp_message_failed: {
    label: "Fallo",
    badge: "bg-red-500/10 text-red-400",
  },
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; status?: string | string[] }>;
}) {
  const params = await searchParams;
  const query = getSearchValue(params.q);
  const rawStatus = getSearchValue(params.status);
  const status = isLeadStatus(rawStatus) ? rawStatus : undefined;
  const hasFilters = Boolean(query || status);

  let leads: SavedLead[] = [];
  let followUpLogs: FollowUpLog[] = [];
  let metrics: AdminMetrics | null = null;
  let hasError = false;
  let hasLogError = false;
  let hasMetricsError = false;

  // Legacy admin route: gymId is not available here.
  // This route is superseded by /<slug>/admin — calls below use a sentinel value
  // so they are unreachable in production (middleware redirects away first).
  const legacyGymId = process.env.LEGACY_GYM_ID ?? "";

  try {
    leads = await getLeads({ gymId: legacyGymId, query, status });
  } catch {
    hasError = true;
  }

  try {
    followUpLogs = await getRecentFollowUpLogs(legacyGymId);
  } catch {
    hasLogError = true;
  }

  try {
    metrics = await getAdminMetrics(legacyGymId);
  } catch {
    hasMetricsError = true;
  }

  if (hasError) {
    return (
      <main className="min-h-screen bg-zinc-950 px-6 py-12">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-8">
            <h1 className="text-2xl font-semibold text-red-400">
              No se pudieron cargar los leads
            </h1>
            <p className="mt-3 text-sm text-red-400/70">
              Revisa la policy de SELECT en Supabase y confirma que la tabla
              leads existe en el esquema public.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      {/* Admin header */}
      <header className="border-b border-zinc-800 bg-zinc-900 px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5" />
              </svg>
            </div>
            <div>
              <span className="font-display text-xs font-bold uppercase tracking-widest text-orange-500">
                GymLeads
              </span>
              <p className="text-sm font-semibold text-zinc-200">
                Panel de administracion
              </p>
            </div>
          </div>

          <form action="/api/admin/logout" method="post">
            <button
              type="submit"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 text-sm font-medium text-zinc-400 transition-colors duration-200 hover:border-zinc-600 hover:text-zinc-200"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
              </svg>
              Salir
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-8">

        {/* Metrics */}
        {hasMetricsError ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-4 text-sm text-red-400">
            No se pudieron cargar las metricas.
          </div>
        ) : metrics ? (
          <section aria-label="Metricas generales">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
              {metricCards.map(({ key, label, accent, bg, border, icon }) => (
                <div
                  key={key}
                  className={`rounded-2xl border ${border} ${bg} p-5 transition-all duration-200 hover:scale-[1.02]`}
                >
                  <div className={`flex items-center gap-2 ${accent}`}>
                    {icon}
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      {label}
                    </p>
                  </div>
                  <p className={`mt-3 font-display text-4xl font-bold ${accent}`}>
                    {metrics[key]}
                  </p>
                  {key === "followUpsSentToday" && (
                    <p className="mt-1 text-xs text-zinc-600">
                      Fallos: {metrics.followUpsFailedToday}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Filters */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
          <form className="flex flex-col gap-4 lg:flex-row lg:items-end" method="get">
            <div className="flex-1 space-y-1.5">
              <label htmlFor="q" className="text-sm font-medium text-zinc-400">
                Buscar por nombre o telefono
              </label>
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Ej. Ana o 5512"
                className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none transition-colors duration-200 placeholder:text-zinc-600 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10"
              />
            </div>

            <div className="space-y-1.5 lg:w-48">
              <label htmlFor="status" className="text-sm font-medium text-zinc-400">
                Estado
              </label>
              <select
                id="status"
                name="status"
                defaultValue={status ?? ""}
                className="h-10 w-full cursor-pointer rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none transition-colors duration-200 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10"
              >
                <option value="">Todos los estados</option>
                {leadStatuses.map((opt) => (
                  <option key={opt} value={opt}>
                    {leadStatusLabels[opt] ?? opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white transition-colors duration-200 hover:bg-orange-600"
              >
                Filtrar
              </button>
              <Link
                href="/admin"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 px-4 text-sm font-medium text-zinc-400 transition-colors duration-200 hover:border-zinc-600 hover:text-zinc-200"
              >
                Limpiar
              </Link>
            </div>
          </form>
        </section>

        {/* Follow-up runner */}
        <FollowUpRunner />

        {/* Leads table */}
        {leads.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900 px-8 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800">
              <svg className="h-6 w-6 text-zinc-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
              </svg>
            </div>
            <h2 className="mt-4 text-lg font-semibold text-zinc-300">
              {hasFilters ? "Sin resultados" : "Aun no hay leads"}
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              {hasFilters
                ? "Prueba otra busqueda o limpia los filtros."
                : "Cuando alguien envie el formulario, aparecera aqui."}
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
                      <tr
                        key={lead.id}
                        className={`align-middle transition-colors duration-150 hover:bg-zinc-800/40 ${rowClass}`}
                      >
                        {/* Prospecto (name + phone) */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <LeadInitials name={lead.name} />
                            <div className="min-w-0">
                              <p className="font-semibold text-zinc-100 truncate max-w-[140px]">
                                {lead.name}
                              </p>
                              <a
                                href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-0.5 block text-xs font-medium text-orange-400 hover:text-orange-300 hover:underline"
                              >
                                {lead.phone}
                              </a>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-zinc-400 max-w-[140px]">
                          <span className="truncate block">{lead.objective || "—"}</span>
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap text-zinc-400">
                          {lead.schedule || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <div className="space-y-2">
                            <StatusBadge status={lead.status} />
                            <LeadStatusSelect
                              leadId={lead.id}
                              initialStatus={lead.status}
                            />
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-800">
                              <div
                                className="h-full rounded-full bg-orange-500"
                                style={{
                                  width: `${((lead.followUpStep ?? 0) / 3) * 100}%`,
                                }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-zinc-500">
                              {lead.followUpStep ?? 0}/3
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-600">
                            Ult: {formatOptionalDate(lead.lastContactedAt)}
                          </p>
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap text-zinc-500 text-xs">
                          {formatOptionalDate(lead.nextFollowUpAt)}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap text-zinc-600 text-xs">
                          {formatDate(lead.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Follow-up log */}
        <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
          <div className="border-b border-zinc-800 px-5 py-4">
            <h2 className="text-sm font-semibold text-zinc-200">
              Historial de seguimientos
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600">
              Registro reciente de mensajes enviados, simulados o con fallo.
            </p>
          </div>

          {hasLogError ? (
            <div className="m-5 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
              No se pudo cargar el historial.
            </div>
          ) : followUpLogs.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-zinc-600">
              Aun no hay eventos de seguimiento registrados.
            </div>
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
                    const cfg =
                      followUpEventConfig[log.eventType] ?? followUpEventConfig.simulated_follow_up_sent;
                    return (
                      <tr
                        key={log.id}
                        className="align-top transition-colors duration-150 hover:bg-zinc-800/40"
                      >
                        <td className="px-5 py-4 whitespace-nowrap text-xs text-zinc-600">
                          {formatDate(log.executedAt)}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-zinc-200">
                            {log.leadName}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-600">
                            {log.leadPhone}
                          </p>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-400">
                            Paso {log.stepProcessed}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.badge}`}
                          >
                            {cfg.label}
                          </span>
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
