import Link from "next/link";

import { FollowUpRunner } from "@/app/admin/follow-up-runner";
import { LeadStatusSelect } from "@/app/admin/lead-status-select";
import {
  getAdminMetrics,
  getLeads,
  getRecentFollowUpLogs,
  isLeadStatus,
  leadStatuses,
  type AdminMetrics,
  type FollowUpLog,
  type SavedLead,
} from "@/lib/leads";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatOptionalDate(value: string | null) {
  return value ? formatDate(value) : "-";
}

function getSearchValue(value: string | string[] | undefined) {
  if (typeof value === "string") {
    return value.trim();
  }

  return "";
}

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

  try {
    leads = await getLeads({ query, status });
  } catch {
    hasError = true;
  }

  try {
    followUpLogs = await getRecentFollowUpLogs();
  } catch {
    hasLogError = true;
  }

  try {
    metrics = await getAdminMetrics();
  } catch {
    hasMetricsError = true;
  }

  if (hasError) {
    return (
      <main className="min-h-screen bg-zinc-50 px-6 py-12">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-8">
            <h1 className="text-2xl font-semibold text-red-900">
              No se pudieron cargar los leads
            </h1>
            <p className="mt-3 text-sm text-red-700">
              Revisa la policy de SELECT en Supabase y confirma que la tabla
              leads existe en el esquema public.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-orange-600">
              Admin
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
              Leads guardados
            </h1>
            <p className="text-sm text-zinc-600">
              Vista simple de los leads captados desde la landing.
            </p>
          </div>

          <form action="/api/admin/logout" method="post">
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50"
            >
              Cerrar sesion
            </button>
          </form>
        </div>

        {hasMetricsError ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700 shadow-sm">
            No se pudieron cargar las metricas del panel.
          </div>
        ) : metrics ? (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Leads nuevos</p>
              <p className="mt-3 text-3xl font-semibold text-zinc-950">{metrics.newLeads}</p>
            </div>
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Contactados</p>
              <p className="mt-3 text-3xl font-semibold text-zinc-950">{metrics.contactedLeads}</p>
            </div>
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Ganados</p>
              <p className="mt-3 text-3xl font-semibold text-zinc-950">{metrics.wonLeads}</p>
            </div>
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Perdidos</p>
              <p className="mt-3 text-3xl font-semibold text-zinc-950">{metrics.lostLeads}</p>
            </div>
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Pendientes de seguimiento</p>
              <p className="mt-3 text-3xl font-semibold text-zinc-950">{metrics.pendingFollowUps}</p>
            </div>
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Follow-ups hoy</p>
              <p className="mt-3 text-3xl font-semibold text-zinc-950">{metrics.followUpsSentToday}</p>
              <p className="mt-2 text-xs text-zinc-500">Fallos hoy: {metrics.followUpsFailedToday}</p>
            </div>
          </section>
        ) : null}

        <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
          <form className="flex flex-col gap-4 lg:flex-row lg:items-end" method="get">
            <div className="flex-1 space-y-2">
              <label htmlFor="q" className="text-sm font-medium text-zinc-800">
                Buscar por nombre o telefono
              </label>
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Ej. Ana o 5512"
                className="h-11 w-full rounded-xl border border-zinc-300 px-4 text-sm text-zinc-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
              />
            </div>

            <div className="space-y-2 lg:w-56">
              <label htmlFor="status" className="text-sm font-medium text-zinc-800">
                Filtrar por status
              </label>
              <select
                id="status"
                name="status"
                defaultValue={status ?? ""}
                className="h-11 w-full rounded-xl border border-zinc-300 bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
              >
                <option value="">Todos</option>
                {leadStatuses.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                Filtrar
              </button>
              <Link
                href="/admin"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-300 bg-white px-5 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50"
              >
                Limpiar
              </Link>
            </div>
          </form>
        </section>

        <FollowUpRunner />

        {leads.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-white px-8 py-16 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-zinc-900">
              {hasFilters ? "No hay resultados" : "Aun no hay leads"}
            </h2>
            <p className="mt-3 text-sm text-zinc-600">
              {hasFilters
                ? "Prueba otra busqueda o limpia los filtros para ver mas leads."
                : "Cuando alguien envie el formulario, aparecera aqui."}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200 text-left">
                <thead className="bg-zinc-100 text-xs uppercase tracking-wide text-zinc-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Phone</th>
                    <th className="px-4 py-3 font-medium">Objective</th>
                    <th className="px-4 py-3 font-medium">Schedule</th>
                    <th className="px-4 py-3 font-medium">Message</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Paso de seguimiento</th>
                    <th className="px-4 py-3 font-medium">Ultimo contacto</th>
                    <th className="px-4 py-3 font-medium">Proximo seguimiento</th>
                    <th className="px-4 py-3 font-medium">Created At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm text-zinc-700">
                  {leads.map((lead) => (
                    <tr key={lead.id} className="align-top">
                      <td className="px-4 py-4 font-medium text-zinc-900">{lead.name}</td>
                      <td className="px-4 py-4 whitespace-nowrap">{lead.phone}</td>
                      <td className="px-4 py-4">{lead.objective || "-"}</td>
                      <td className="px-4 py-4">{lead.schedule || "-"}</td>
                      <td className="px-4 py-4 max-w-xs whitespace-pre-wrap">{lead.message || "-"}</td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <LeadStatusSelect leadId={lead.id} initialStatus={lead.status} />
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-zinc-700">{lead.followUpStep ?? 0}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-zinc-500">{formatOptionalDate(lead.lastContactedAt)}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-zinc-500">{formatOptionalDate(lead.nextFollowUpAt)}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-zinc-500">{formatDate(lead.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-zinc-950">Historial de follow-up</h2>
            <p className="text-sm text-zinc-600">
              Registro reciente de seguimientos simulados, enviados por WhatsApp o con fallo.
            </p>
          </div>

          {hasLogError ? (
            <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              No se pudo cargar el historial de follow-up. Revisa la tabla y la policy de SELECT en Supabase.
            </div>
          ) : followUpLogs.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center text-sm text-zinc-600">
              Aun no hay eventos de follow-up registrados.
            </div>
          ) : (
            <div className="mt-5 overflow-hidden rounded-2xl border border-zinc-200">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-200 text-left">
                  <thead className="bg-zinc-100 text-xs uppercase tracking-wide text-zinc-600">
                    <tr>
                      <th className="px-4 py-3 font-medium">Fecha</th>
                      <th className="px-4 py-3 font-medium">Lead</th>
                      <th className="px-4 py-3 font-medium">Telefono</th>
                      <th className="px-4 py-3 font-medium">Step</th>
                      <th className="px-4 py-3 font-medium">Evento</th>
                      <th className="px-4 py-3 font-medium">Mensaje</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-sm text-zinc-700">
                    {followUpLogs.map((log) => (
                      <tr key={log.id} className="align-top">
                        <td className="px-4 py-4 whitespace-nowrap text-zinc-500">{formatDate(log.executedAt)}</td>
                        <td className="px-4 py-4 font-medium text-zinc-900">{log.leadName}</td>
                        <td className="px-4 py-4 whitespace-nowrap">{log.leadPhone}</td>
                        <td className="px-4 py-4 whitespace-nowrap text-zinc-700">{log.stepProcessed}</td>
                        <td className="px-4 py-4 whitespace-nowrap text-zinc-500">{log.eventType}</td>
                        <td className="px-4 py-4 max-w-xl whitespace-pre-wrap text-zinc-600">{log.message || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
