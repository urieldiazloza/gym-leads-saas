import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { LeadStatusSelect } from "@/app/[slug]/admin/lead-status-select";
import { getGymBySlug, isGymActive } from "@/lib/gyms";
import {
  getFollowUpLogsForLead,
  getLeadById,
  leadStatusLabels,
  type FollowUpLog,
  type LeadStatus,
  type SavedLead,
} from "@/lib/leads";

const statusConfig: Record<LeadStatus, { badge: string; dot: string }> = {
  new: { badge: "bg-blue-500/10 text-blue-400", dot: "bg-blue-400" },
  contacted: { badge: "bg-orange-500/10 text-orange-400", dot: "bg-orange-400" },
  won: { badge: "bg-emerald-500/10 text-emerald-400", dot: "bg-emerald-400" },
  lost: { badge: "bg-zinc-800 text-zinc-500", dot: "bg-zinc-600" },
};

const followUpEventConfig: Record<string, { label: string; badge: string }> = {
  simulated_follow_up_sent: {
    label: "Simulado",
    badge: "bg-zinc-800 text-zinc-400",
  },
  whatsapp_message_sent: {
    label: "WhatsApp enviado",
    badge: "bg-emerald-500/10 text-emerald-400",
  },
  whatsapp_message_failed: {
    label: "Fallido",
    badge: "bg-red-500/10 text-red-400",
  },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatOptionalDate(value: string | null) {
  return value ? formatDate(value) : "Sin fecha";
}

function StatusBadge({ status }: { status: LeadStatus }) {
  const cfg = statusConfig[status];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {leadStatusLabels[status] ?? status}
    </span>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/[0.03] px-4 py-3 ring-1 ring-inset ring-white/[0.05]">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
        {label}
      </p>
      <p className="mt-1 text-sm text-zinc-300">{value || "-"}</p>
    </div>
  );
}

function FollowUpProgress({ lead }: { lead: SavedLead }) {
  return (
    <div className="flex items-center gap-2">
      {[1, 2, 3].map((step) => (
        <div
          key={step}
          className={`h-1.5 w-8 rounded-full ${
            lead.followUpStep >= step ? "bg-orange-500" : "bg-white/[0.08]"
          }`}
        />
      ))}
      <span className="text-xs font-semibold text-zinc-600">
        {lead.followUpStep}/3
      </span>
    </div>
  );
}

function Timeline({ logs }: { logs: FollowUpLog[] }) {
  if (logs.length === 0) {
    return (
      <div className="rounded-lg bg-white/[0.02] px-5 py-8 text-center text-sm text-zinc-600 ring-1 ring-inset ring-white/[0.05]">
        Aun no hay seguimientos para este prospecto.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {logs.map((log) => {
        const cfg =
          followUpEventConfig[log.eventType] ??
          followUpEventConfig.simulated_follow_up_sent;

        return (
          <article
            key={log.id}
            className="rounded-lg bg-white/[0.025] px-4 py-3 ring-1 ring-inset ring-white/[0.06]"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-400">
                Paso {log.stepProcessed}
              </span>
              <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${cfg.badge}`}>
                {cfg.label}
              </span>
              <time className="text-xs text-zinc-600">{formatDate(log.executedAt)}</time>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-400">
              {log.message || "-"}
            </p>
          </article>
        );
      })}
    </div>
  );
}

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  if (!isGymActive(gym)) {
    redirect(`/${slug}/admin/billing`);
  }

  const lead = await getLeadById(id, gym.id);
  if (!lead) notFound();

  let logs: FollowUpLog[] = [];
  let hasLogError = false;

  try {
    logs = await getFollowUpLogsForLead(lead.id, gym.id);
  } catch {
    hasLogError = true;
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="border-b border-white/[0.05] pb-5">
        <Link
          href={`/${slug}/admin`}
          className="text-xs font-semibold uppercase tracking-wider text-zinc-600 transition-colors hover:text-orange-400"
        >
          Volver al dashboard
        </Link>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              {lead.name}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Prospecto captado el {formatDate(lead.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={lead.status} />
            <LeadStatusSelect
              leadId={lead.id}
              initialStatus={lead.status}
              slug={slug}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="space-y-4">
          <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
            <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
              <h2 className="text-sm font-semibold text-white">Datos del lead</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Informacion capturada desde la landing del gimnasio
              </p>
            </div>
            <div className="grid gap-3 px-5 py-5">
              <DetailRow label="Telefono" value={lead.phone} />
              <DetailRow label="Objetivo" value={lead.objective} />
              <DetailRow label="Horario preferido" value={lead.schedule} />
              <DetailRow
                label="Acepta WhatsApp"
                value={lead.whatsappOptIn ? "Si" : "No"}
              />
              <DetailRow
                label="Ultimo contacto"
                value={formatOptionalDate(lead.lastContactedAt)}
              />
              <DetailRow
                label="Proximo contacto"
                value={formatOptionalDate(lead.nextFollowUpAt)}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
            <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
              <h2 className="text-sm font-semibold text-white">Seguimiento</h2>
            </div>
            <div className="space-y-3 px-5 py-5">
              <FollowUpProgress lead={lead} />
              <p className="text-sm leading-6 text-zinc-500">
                El seguimiento automatico procesa hasta tres contactos por
                WhatsApp cuando el prospecto acepta recibir mensajes.
              </p>
              <a
                href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-600"
              >
                Abrir WhatsApp
              </a>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
          <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
            <h2 className="text-sm font-semibold text-white">Timeline comercial</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Historial de mensajes enviados o simulados para este prospecto
            </p>
          </div>
          <div className="px-5 py-5">
            {hasLogError ? (
              <div className="rounded-lg bg-red-500/5 px-4 py-3 text-sm text-red-400 ring-1 ring-inset ring-red-500/20">
                No se pudo cargar el timeline.
              </div>
            ) : (
              <Timeline logs={logs} />
            )}
          </div>
        </section>
      </div>

      {lead.message ? (
        <section className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
          <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
            <h2 className="text-sm font-semibold text-white">Comentarios</h2>
          </div>
          <p className="px-5 py-5 text-sm leading-6 text-zinc-400">
            {lead.message}
          </p>
        </section>
      ) : null}
    </div>
  );
}
