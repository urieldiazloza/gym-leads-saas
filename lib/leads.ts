import { dispatchFollowUp, followUpEventTypes, prepareFollowUpMessage, type FollowUpChannel, type FollowUpDeliveryMode, type FollowUpEventType } from "@/lib/follow-up";
import { getFollowUpDeliveryMode } from "@/lib/follow-up-config";
import { supabaseAdmin } from "@/lib/supabase";
import type { Gym } from "@/lib/gyms";

export const leadStatuses = ["new", "contacted", "won", "lost"] as const;

export const leadStatusLabels: Record<string, string> = {
  new: "Nuevo",
  contacted: "Contactado",
  won: "Ganado",
  lost: "Perdido",
};

export const objectiveOptions = [
  "Bajar de peso",
  "Ganar masa muscular",
  "Mejorar condicion fisica",
  "Tonificar el cuerpo",
  "Rehabilitacion y salud",
  "Deporte especifico",
  "Otro",
] as const;

export const scheduleOptions = [
  "Mananas (6am - 12pm)",
  "Tardes (12pm - 6pm)",
  "Noches (6pm - 10pm)",
  "Solo fines de semana",
  "Horario flexible",
] as const;

export type LeadStatus = (typeof leadStatuses)[number];

export type LeadPayload = {
  name: string;
  phone: string;
  objective: string;
  schedule: string;
  message: string;
  whatsappOptIn: boolean;
};

export type LeadFieldErrors = Partial<Record<keyof LeadPayload, string>>;

export type SavedLead = LeadPayload & {
  id: string;
  status: LeadStatus;
  whatsappOptIn: boolean;
  followUpStep: number;
  lastContactedAt: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
};

export type LeadApiResponse = {
  success: boolean;
  message: string;
  errors?: LeadFieldErrors;
  lead?: SavedLead;
};

export type FollowUpResult = {
  leadId: string;
  name: string;
  phone: string;
  stepProcessed: number;
  message: string;
  updatedFollowUpStep: number;
  lastContactedAt: string;
  nextFollowUpAt: string | null;
  channel: FollowUpChannel;
  deliveryMode: FollowUpDeliveryMode;
  eventType: FollowUpEventType;
};

export type FollowUpFailure = {
  leadId: string;
  name: string;
  phone: string;
  stepProcessed: number;
  message: string;
  errorMessage: string;
  channel: FollowUpChannel;
  deliveryMode: FollowUpDeliveryMode;
  eventType: FollowUpEventType;
};

export type FollowUpBatchResult = {
  processed: FollowUpResult[];
  failed: FollowUpFailure[];
  processedCount: number;
  failedCount: number;
  deliveryMode: FollowUpDeliveryMode;
};

export type FollowUpLog = {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  stepProcessed: number;
  message: string;
  eventType: FollowUpEventType;
  executedAt: string;
};

export type LeadFilters = {
  query?: string;
  status?: LeadStatus;
  gymId: string;
};

export type AdminMetrics = {
  newLeads: number;
  contactedLeads: number;
  wonLeads: number;
  lostLeads: number;
  pendingFollowUps: number;
  followUpsSentToday: number;
  followUpsFailedToday: number;
};

export const emptyLeadPayload: LeadPayload = {
  name: "",
  phone: "",
  objective: "",
  schedule: "",
  message: "",
  whatsappOptIn: false,
};

function getStringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getBooleanValue(value: unknown) {
  return value === true;
}

export function normalizeLeadPayload(input: unknown): LeadPayload {
  const record =
    input !== null && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};

  return {
    name: getStringValue(record.name),
    phone: getStringValue(record.phone),
    objective: getStringValue(record.objective),
    schedule: getStringValue(record.schedule),
    message: getStringValue(record.message),
    whatsappOptIn: getBooleanValue(record.whatsappOptIn),
  };
}

export function validateLeadPayload(payload: LeadPayload): LeadFieldErrors {
  const errors: LeadFieldErrors = {};

  if (!payload.name.trim()) {
    errors.name = "El nombre es obligatorio.";
  }

  if (!payload.phone.trim()) {
    errors.phone = "El telefono es obligatorio.";
  } else {
    const digits = payload.phone.replace(/\D/g, "");
    if (digits.length < 10) {
      errors.phone = "Ingresa al menos 10 digitos.";
    }
  }

  return errors;
}

export function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && leadStatuses.includes(value as LeadStatus);
}

export async function saveLead(payload: LeadPayload, gymId: string) {
  const { data, error } = await supabaseAdmin
    .from("leads")
    .insert({
      gym_id: gymId,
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

function normalizeLeadSearchQuery(value: string) {
  return value.trim().replace(/[,%()]/g, "");
}

export async function getLeads(filters: LeadFilters): Promise<SavedLead[]> {
  let query = supabaseAdmin
    .from("leads")
    .select(
      "id, name, phone, objective, schedule, message, status, whatsapp_opt_in, follow_up_step, last_contacted_at, next_follow_up_at, created_at",
    )
    .eq("gym_id", filters.gymId);

  const normalizedQuery = filters.query
    ? normalizeLeadSearchQuery(filters.query)
    : "";

  if (normalizedQuery) {
    query = query.or(
      `name.ilike.%${normalizedQuery}%,phone.ilike.%${normalizedQuery}%`,
    );
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query.order("created_at", { ascending: false });

  if (error || !data) {
    throw new Error(error?.message || "No se pudieron cargar los leads.");
  }

  return data.map(mapSavedLead);
}

export async function getRecentFollowUpLogs(gymId: string, limit = 20): Promise<FollowUpLog[]> {
  const { data, error } = await supabaseAdmin
    .from("follow_up_logs")
    .select(
      "id, lead_id, lead_name, lead_phone, step_processed, message, event_type, executed_at",
    )
    .eq("gym_id", gymId)
    .order("executed_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    throw new Error(error?.message || "No se pudieron cargar los logs de seguimiento.");
  }

  return data.map(mapFollowUpLog);
}

export async function getAdminMetrics(gymId: string): Promise<AdminMetrics> {
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const startOfDayIso = startOfDay.toISOString();
  const nowIso = now.toISOString();

  const [
    newLeads,
    contactedLeads,
    wonLeads,
    lostLeads,
    pendingInitial,
    pendingScheduled,
    followUpsSentToday,
    followUpsFailedToday,
  ] = await Promise.all([
    countLeadsByStatus("new", gymId),
    countLeadsByStatus("contacted", gymId),
    countLeadsByStatus("won", gymId),
    countLeadsByStatus("lost", gymId),
    countRows(
      supabaseAdmin
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("gym_id", gymId)
        .eq("whatsapp_opt_in", true)
        .eq("follow_up_step", 0)
        .is("next_follow_up_at", null)
        .neq("status", "won")
        .neq("status", "lost"),
    ),
    countRows(
      supabaseAdmin
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("gym_id", gymId)
        .eq("whatsapp_opt_in", true)
        .in("follow_up_step", [1, 2])
        .lte("next_follow_up_at", nowIso)
        .neq("status", "won")
        .neq("status", "lost"),
    ),
    countRows(
      supabaseAdmin
        .from("follow_up_logs")
        .select("id", { count: "exact", head: true })
        .eq("gym_id", gymId)
        .gte("executed_at", startOfDayIso)
        .in("event_type", ["simulated_follow_up_sent", "whatsapp_message_sent"]),
    ),
    countRows(
      supabaseAdmin
        .from("follow_up_logs")
        .select("id", { count: "exact", head: true })
        .eq("gym_id", gymId)
        .gte("executed_at", startOfDayIso)
        .eq("event_type", "whatsapp_message_failed"),
    ),
  ]);

  return {
    newLeads,
    contactedLeads,
    wonLeads,
    lostLeads,
    pendingFollowUps: pendingInitial + pendingScheduled,
    followUpsSentToday,
    followUpsFailedToday,
  };
}

export async function updateLeadStatus(id: string, status: LeadStatus, gymId: string) {
  const { data, error } = await supabaseAdmin
    .from("leads")
    .update({ status })
    .eq("id", id)
    .eq("gym_id", gymId)
    .select(
      "id, name, phone, objective, schedule, message, status, whatsapp_opt_in, follow_up_step, last_contacted_at, next_follow_up_at, created_at",
    )
    .single();

  if (error || !data) {
    throw new Error(error?.message || "No se pudo actualizar el status.");
  }

  return mapSavedLead(data);
}

export async function processPendingFollowUps(gymId: string, gym: Gym): Promise<FollowUpBatchResult> {
  const leads = await getLeads({ gymId });
  const now = new Date();
  const processed: FollowUpResult[] = [];
  const failed: FollowUpFailure[] = [];

  for (const lead of leads) {
    if (!shouldProcessFollowUp(lead, now)) {
      continue;
    }

    const followUpPlan = buildFollowUpPlanForLead(lead, now);
    if (!followUpPlan) {
      continue;
    }

    const preparedMessage = prepareFollowUpMessage({
      leadName: lead.name,
      stepProcessed: followUpPlan.stepProcessed,
      channel: "whatsapp",
    });

    if (!preparedMessage) {
      continue;
    }

    const dispatchResult = await dispatchFollowUp({
      leadPhone: lead.phone,
      preparedMessage,
    });

    if (!dispatchResult.success) {
      const errorMessage =
        dispatchResult.errorMessage || "No se pudo enviar el follow-up.";

      try {
        await saveFollowUpLog({
          leadId: lead.id,
          gymId,
          leadName: lead.name,
          leadPhone: lead.phone,
          stepProcessed: preparedMessage.stepProcessed,
          message: `${preparedMessage.message}\n\nError: ${errorMessage}`,
          eventType: dispatchResult.eventType,
          executedAt: followUpPlan.lastContactedAt,
        });
      } catch (error) {
        console.error("No se pudo guardar el log de error de follow-up.", error);
      }

      failed.push({
        leadId: lead.id,
        name: lead.name,
        phone: lead.phone,
        stepProcessed: preparedMessage.stepProcessed,
        message: preparedMessage.message,
        errorMessage,
        channel: dispatchResult.channel,
        deliveryMode: dispatchResult.deliveryMode,
        eventType: dispatchResult.eventType,
      });
      continue;
    }

    let updatedLead: SavedLead;

    try {
      updatedLead = await updateLeadFollowUp(lead.id, gymId, {
        followUpStep: followUpPlan.updatedFollowUpStep,
        lastContactedAt: followUpPlan.lastContactedAt,
        nextFollowUpAt: followUpPlan.nextFollowUpAt,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el lead despues del envio.";

      failed.push({
        leadId: lead.id,
        name: lead.name,
        phone: lead.phone,
        stepProcessed: preparedMessage.stepProcessed,
        message: preparedMessage.message,
        errorMessage,
        channel: dispatchResult.channel,
        deliveryMode: dispatchResult.deliveryMode,
        eventType: dispatchResult.eventType,
      });
      continue;
    }

    try {
      await saveFollowUpLog({
        leadId: updatedLead.id,
        gymId,
        leadName: updatedLead.name,
        leadPhone: updatedLead.phone,
        stepProcessed: preparedMessage.stepProcessed,
        message: dispatchResult.message,
        eventType: dispatchResult.eventType,
        executedAt: followUpPlan.lastContactedAt,
      });
    } catch (error) {
      console.error("No se pudo guardar el log de follow-up.", error);
    }

    processed.push({
      leadId: updatedLead.id,
      name: updatedLead.name,
      phone: updatedLead.phone,
      stepProcessed: preparedMessage.stepProcessed,
      message: dispatchResult.message,
      updatedFollowUpStep: updatedLead.followUpStep,
      lastContactedAt: updatedLead.lastContactedAt ?? followUpPlan.lastContactedAt,
      nextFollowUpAt: updatedLead.nextFollowUpAt,
      channel: dispatchResult.channel,
      deliveryMode: dispatchResult.deliveryMode,
      eventType: dispatchResult.eventType,
    });
  }

  return {
    processed,
    failed,
    processedCount: processed.length,
    failedCount: failed.length,
    deliveryMode: getFollowUpDeliveryMode(),
  };
}

function shouldProcessFollowUp(lead: SavedLead, now: Date) {
  if (!lead.whatsappOptIn) {
    return false;
  }

  if (lead.status === "won" || lead.status === "lost") {
    return false;
  }

  if (lead.followUpStep > 2) {
    return false;
  }

  if (!lead.nextFollowUpAt) {
    return lead.followUpStep === 0;
  }

  return new Date(lead.nextFollowUpAt) <= now;
}

function buildFollowUpPlanForLead(lead: SavedLead, now: Date) {
  const lastContactedAt = now.toISOString();

  if (lead.followUpStep === 0) {
    return {
      stepProcessed: 0,
      updatedFollowUpStep: 1,
      lastContactedAt,
      nextFollowUpAt: addDays(now, 1).toISOString(),
    };
  }

  if (lead.followUpStep === 1) {
    return {
      stepProcessed: 1,
      updatedFollowUpStep: 2,
      lastContactedAt,
      nextFollowUpAt: addDays(now, 2).toISOString(),
    };
  }

  if (lead.followUpStep === 2) {
    return {
      stepProcessed: 2,
      updatedFollowUpStep: 3,
      lastContactedAt,
      nextFollowUpAt: null,
    };
  }

  return null;
}

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

async function updateLeadFollowUp(
  id: string,
  gymId: string,
  input: {
    followUpStep: number;
    lastContactedAt: string;
    nextFollowUpAt: string | null;
  },
) {
  const { data, error } = await supabaseAdmin
    .from("leads")
    .update({
      follow_up_step: input.followUpStep,
      last_contacted_at: input.lastContactedAt,
      next_follow_up_at: input.nextFollowUpAt,
    })
    .eq("id", id)
    .eq("gym_id", gymId)
    .select(
      "id, name, phone, objective, schedule, message, status, whatsapp_opt_in, follow_up_step, last_contacted_at, next_follow_up_at, created_at",
    )
    .single();

  if (error || !data) {
    throw new Error(error?.message || "No se pudo actualizar el seguimiento.");
  }

  return mapSavedLead(data);
}

async function saveFollowUpLog(input: {
  leadId: string;
  gymId: string;
  leadName: string;
  leadPhone: string;
  stepProcessed: number;
  message: string;
  eventType: FollowUpEventType;
  executedAt: string;
}) {
  const { error } = await supabaseAdmin.from("follow_up_logs").insert({
    lead_id: input.leadId,
    gym_id: input.gymId,
    lead_name: input.leadName,
    lead_phone: input.leadPhone,
    step_processed: input.stepProcessed,
    message: input.message,
    event_type: input.eventType,
    executed_at: input.executedAt,
  });

  if (error) {
    throw new Error(error.message || "No se pudo guardar el log de seguimiento.");
  }
}

async function countLeadsByStatus(status: LeadStatus, gymId: string) {
  return countRows(
    supabaseAdmin
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("status", status)
      .eq("gym_id", gymId),
  );
}

async function countRows(
  query: PromiseLike<{
    count: number | null;
    error: { message?: string } | null;
  }>,
) {
  const { count, error } = await query;

  if (error) {
    throw new Error(error.message || "No se pudo calcular una metrica.");
  }

  return count ?? 0;
}

function mapSavedLead(data: {
  id: string;
  name: string;
  phone: string;
  objective: string | null;
  schedule: string | null;
  message: string | null;
  status: LeadStatus | null;
  whatsapp_opt_in: boolean | null;
  follow_up_step: number | null;
  last_contacted_at: string | null;
  next_follow_up_at: string | null;
  created_at: string;
}): SavedLead {
  return {
    id: data.id,
    name: data.name,
    phone: data.phone,
    objective: data.objective ?? "",
    schedule: data.schedule ?? "",
    message: data.message ?? "",
    whatsappOptIn: data.whatsapp_opt_in ?? false,
    status: data.status ?? "new",
    followUpStep: data.follow_up_step ?? 0,
    lastContactedAt: data.last_contacted_at,
    nextFollowUpAt: data.next_follow_up_at,
    createdAt: data.created_at,
  };
}

function mapFollowUpLog(data: {
  id: string;
  lead_id: string;
  lead_name: string | null;
  lead_phone: string | null;
  step_processed: number | null;
  message: string | null;
  event_type: string | null;
  executed_at: string;
}): FollowUpLog {
  return {
    id: data.id,
    leadId: data.lead_id,
    leadName: data.lead_name ?? "-",
    leadPhone: data.lead_phone ?? "-",
    stepProcessed: data.step_processed ?? 0,
    message: data.message ?? "",
    eventType: isFollowUpEventType(data.event_type)
      ? data.event_type
      : "simulated_follow_up_sent",
    executedAt: data.executed_at,
  };
}

function isFollowUpEventType(value: unknown): value is FollowUpEventType {
  return (
    typeof value === "string" &&
    followUpEventTypes.includes(value as FollowUpEventType)
  );
}
