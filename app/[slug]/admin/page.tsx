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

const statusConfig: Record<LeadStatus, { badge: string; dot: string }> = {
  new: { badge: "bg-blue-500/10 text-blue-400", dot: "bg-blue-400" },
  contacted: { badge: "bg-orange-500/10 text-orange-400", dot: "bg-orange-400" },
  won: { badge: "bg-emerald-500/10 text-emerald-400", dot: "bg-emerald-400" },
  lost: { badge: "bg-zinc-800 text-zinc-500", dot: "bg-zinc-600" },
};

function StatusBadge({ status }: { status: LeadStatus }) {
  const cfg = statusConfig[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {leadStatusLabels[status] ?? status}
    </span>
  );
}

function LeadAvatar({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();
  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-xs font-bold text-orange-400"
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
  iconBg: string;
  icon: React.ReactNode;
}> = [
  {
    key: "newLeads",
    label: "Nuevos",
    accent: "text-blue-400",
    iconBg: "bg-blue-500/15 text-blue-400",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
      </svg>
    ),
  },
  {
    key: "contactedLeads",
    label: "Contactados",
    accent: "text-orange-400",
    iconBg: "bg-orange-500/15 text-orange-400",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
      </svg>
    ),
  },
  {
    key: "wonLeads",
    label: "Ganados",
    accent: "text-emerald-400",
    iconBg: "bg-emerald-500/15 text-emerald-400",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    ),
  },
  {
    key: "lostLeads",
    label: "Perdidos",
    accent: "text-zinc-500",
    iconBg: "bg-zinc-800 text-zinc-500",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    ),
  },
  {
    key: "pendingFollowUps",
    label: "Pendientes",
    accent: "text-amber-400",
    iconBg: "bg-amber-500/15 text-amber-400",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    ),
  },
  {
    key: "followUpsSentToday",
    label: "Follow-ups hoy",
    accent: "text-violet-400",
    iconBg: "bg-violet-500/15 text-violet-400",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
      </svg>
    ),
  },
];

const followUpEventConfig: Record<string, { label: string; badge: string }> = {
  simulated_follow_up_sent: { label: "Simulado", badge: "bg-zinc-800 text-zinc-400" },
  whatsapp_message_sent: { label: "WhatsApp enviado", badge: "bg-emerald-500/10 text-emerald-400" },
  whatsapp_message_failed: { label: "Fallido", badge: "bg-red-500/10 text-red-400" },
};

const TABLE_COLS = ["Prospecto", "Objetivo", "Horario", "Estado", "Seguimiento", "Próx. contacto", "Registrado"];
const LOG_COLS = ["Fecha", "Lead", "Paso", "Estado", "Mensaje"];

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
  const gymName = gym.customName ?? gym.name;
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
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-xl bg-red-500/5 p-6 ring-1 ring-inset ring-red-500/20">
          <p className="text-sm font-semibold text-red-400">
            No se pudieron cargar los leads. Revisa la configuración de Supabase.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page header */}
      <div className="border-b border-white/[0.05] pb-5">
        <h1 className="font-display text-2xl font-bold text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-zinc-500">{gymName} — prospectos y seguimientos</p>
      </div>

      {/* Metrics */}
      {hasMetricsError ? (
        <div className="rounded-xl bg-red-500/5 p-4 ring-1 ring-inset ring-red-500/20 text-sm text-red-400">
          No se pudieron cargar las métricas.
        </div>
      ) : metrics ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {metricCards.map(({ key, label, accent, iconBg, icon }) => (
            <div
              key={key}
              className="rounded-xl bg-white/[0.025] p-4 ring-1 ring-inset ring-white/[0.06] transition-all duration-200 hover:ring-white/10"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{label}</p>
                  <p className={`mt-2 font-display text-3xl font-bold leading-none ${accent}`}>
                    {metrics![key]}
                  </p>
                  {key === "followUpsSentToday" && (
                    <p className="mt-1.5 text-[11px] text-zinc-600">
                      Fallos: {metrics!.followUpsFailedToday}
                    </p>
                  )}
                </div>
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
                  {icon}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Follow-up runner */}
      <FollowUpRunner slug={slug} />

      {/* Leads table */}
      <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
        {/* Header + filters */}
        <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-white">Prospectos captados</h2>
              <span className="rounded-md bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-400">
                {leads.length}
              </span>
            </div>
            <form className="flex flex-wrap gap-2" method="get">
              <div className="relative min-w-40 flex-1">
                <div className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center">
                  <svg className="h-3.5 w-3.5 text-zinc-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                  </svg>
                </div>
                <input
                  id="q"
                  name="q"
                  type="search"
                  defaultValue={query}
                  placeholder="Buscar por nombre o teléfono..."
                  className="h-8 w-full rounded-lg bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-zinc-600 outline-none ring-1 ring-white/[0.08] transition-all focus:ring-orange-500/40"
                />
              </div>
              <select
                id="status"
                name="status"
                defaultValue={status ?? ""}
                className="h-8 cursor-pointer rounded-lg bg-white/[0.04] px-2.5 text-xs text-white outline-none ring-1 ring-white/[0.08] transition-all focus:ring-orange-500/40"
              >
                <option value="" className="bg-zinc-900">Todos</option>
                {leadStatuses.map((opt) => (
                  <option key={opt} value={opt} className="bg-zinc-900">
                    {leadStatusLabels[opt] ?? opt}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-8 cursor-pointer rounded-lg bg-orange-500 px-3 text-xs font-semibold text-white transition-colors hover:bg-orange-600"
              >
                Filtrar
              </button>
              {hasFilters && (
                <Link
                  href={`/${slug}/admin`}
                  className="flex h-8 items-center rounded-lg px-3 text-xs font-medium text-zinc-500 ring-1 ring-white/[0.08] transition-colors hover:text-zinc-200"
                >
                  Limpiar
                </Link>
              )}
            </form>
          </div>
        </div>

        {/* Empty state */}
        {leads.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.03]">
              <svg className="h-6 w-6 text-zinc-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
              </svg>
            </div>
            <h3 className="mt-3 text-sm font-semibold text-zinc-300">
              {hasFilters ? "Sin resultados" : "Aún no hay prospectos"}
            </h3>
            <p className="mt-1 text-xs text-zinc-600">
              {hasFilters
                ? "Prueba con otra búsqueda o limpia los filtros."
                : "Cuando alguien llene el formulario, aparecerá aquí."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.05]">
                  {TABLE_COLS.map((col) => (
                    <th
                      key={col}
                      className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className={`border-b border-white/[0.03] transition-colors hover:bg-white/[0.025] ${
                      lead.status === "lost" ? "opacity-55" : ""
                    } ${lead.status === "won" ? "bg-emerald-500/[0.02]" : ""}`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <LeadAvatar name={lead.name} />
                        <div className="min-w-0">
                          <Link
                            href={`/${slug}/admin/leads/${lead.id}`}
                            className="block max-w-[140px] truncate font-semibold text-white transition-colors hover:text-orange-300"
                          >
                            {lead.name}
                          </Link>
                          <a
                            href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 flex items-center gap-1 text-xs text-orange-400 transition-colors hover:text-orange-300"
                          >
                            <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                            </svg>
                            {lead.phone}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="block max-w-[120px] truncate text-zinc-400">
                        {lead.objective || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-zinc-400">
                      {lead.schedule || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="space-y-1.5">
                        <StatusBadge status={lead.status} />
                        <LeadStatusSelect
                          leadId={lead.id}
                          initialStatus={lead.status}
                          slug={slug}
                        />
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3].map((step) => (
                          <div
                            key={step}
                            className={`h-1.5 w-5 rounded-full transition-colors ${
                              (lead.followUpStep ?? 0) >= step
                                ? "bg-orange-500"
                                : "bg-white/[0.08]"
                            }`}
                          />
                        ))}
                        <span className="text-xs font-semibold text-zinc-600">
                          {lead.followUpStep ?? 0}/3
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-zinc-600">
                        {lead.lastContactedAt ? formatDate(lead.lastContactedAt) : "Sin contacto"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-zinc-500">
                      {formatOptionalDate(lead.nextFollowUpAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-zinc-600">
                      {formatDate(lead.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Follow-up logs */}
      <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
        <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
          <h2 className="text-sm font-semibold text-white">Historial de seguimientos</h2>
        </div>

        {hasLogError ? (
          <div className="m-5 rounded-xl bg-red-500/5 p-4 ring-1 ring-inset ring-red-500/20 text-sm text-red-400">
            No se pudo cargar el historial.
          </div>
        ) : followUpLogs.length === 0 ? (
          <div className="py-10 text-center text-sm text-zinc-600">
            Aún no hay eventos de seguimiento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.05]">
                  {LOG_COLS.map((col) => (
                    <th
                      key={col}
                      className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {followUpLogs.map((log: FollowUpLog) => {
                  const cfg =
                    followUpEventConfig[log.eventType] ??
                    followUpEventConfig.simulated_follow_up_sent;
                  return (
                    <tr
                      key={log.id}
                      className="border-b border-white/[0.03] align-top transition-colors hover:bg-white/[0.025]"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-zinc-600">
                        {formatDate(log.executedAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-zinc-200">{log.leadName}</p>
                        <p className="mt-0.5 text-xs text-zinc-600">{log.leadPhone}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="rounded-md bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-400">
                          Paso {log.stepProcessed}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${cfg.badge}`}>
                          {cfg.label}
                        </span>
                      </td>
                      <td className="max-w-sm px-5 py-3.5 text-xs text-zinc-500">
                        <p className="line-clamp-2">{log.message || "—"}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
