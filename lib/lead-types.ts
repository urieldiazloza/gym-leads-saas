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

export const emptyLeadPayload: LeadPayload = {
  name: "",
  phone: "",
  objective: "",
  schedule: "",
  message: "",
  whatsappOptIn: false,
};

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

function getStringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getBooleanValue(value: unknown) {
  return value === true;
}

export function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && leadStatuses.includes(value as LeadStatus);
}
