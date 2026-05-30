"use client";

import { useState } from "react";

import {
  emptyLeadPayload,
  objectiveOptions,
  scheduleOptions,
  validateLeadPayload,
  type LeadApiResponse,
  type LeadFieldErrors,
  type LeadPayload,
} from "@/lib/leads";

const objectiveIcons: Record<string, string> = {
  "Bajar de peso": "🔥",
  "Ganar masa muscular": "💪",
  "Mejorar condicion fisica": "⚡",
  "Tonificar el cuerpo": "✨",
  "Rehabilitacion y salud": "🩺",
  "Deporte especifico": "🏃",
  Otro: "•••",
};

const scheduleIcons: Record<string, string> = {
  "Mananas (6am - 12pm)": "🌅",
  "Tardes (12pm - 6pm)": "☀️",
  "Noches (6pm - 10pm)": "🌙",
  "Solo fines de semana": "📅",
  "Horario flexible": "🔄",
};

function FieldError({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-red-400" role="alert">
      <svg
        className="h-3.5 w-3.5 shrink-0"
        fill="currentColor"
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
          clipRule="evenodd"
        />
      </svg>
      {error}
    </p>
  );
}

export function LeadForm({ gymSlug }: { gymSlug?: string }) {
  const [fields, setFields] = useState<LeadPayload>(emptyLeadPayload);
  const [errors, setErrors] = useState<LeadFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [serverError, setServerError] = useState("");

  function updateField(
    field: Exclude<keyof LeadPayload, "whatsappOptIn">,
    value: string,
  ) {
    setFields((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  function updateWhatsAppOptIn(value: boolean) {
    setFields((current) => ({ ...current, whatsappOptIn: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateLeadPayload(fields);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setServerError("Revisa los campos marcados e intenta nuevamente.");
      return;
    }

    setIsSubmitting(true);
    setServerError("");

    try {
      const apiUrl = gymSlug ? `/api/${gymSlug}/leads` : "/api/leads";
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });

      const result = (await response.json()) as LeadApiResponse;

      if (!response.ok || !result.success) {
        setErrors(result.errors ?? {});
        setServerError(result.message || "No se pudo guardar el lead.");
        return;
      }

      setFields(emptyLeadPayload);
      setErrors({});
      setIsSuccess(true);
    } catch {
      setServerError("Ocurrio un error inesperado. Intenta nuevamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSuccess) {
    return (
      <div className="rounded-[2rem] border border-emerald-500/20 bg-zinc-900 p-8 text-center shadow-[0_20px_80px_-20px_rgba(249,115,22,0.2)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 ring-2 ring-emerald-500/30">
          <svg
            className="h-8 w-8 text-emerald-400"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m4.5 12.75 6 6 9-13.5"
            />
          </svg>
        </div>
        <h2 className="font-display mt-5 text-2xl font-bold uppercase tracking-wide text-white">
          Recibimos tu registro
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-400">
          Un asesor te contactara por WhatsApp en menos de 24 horas para
          ayudarte a elegir el plan ideal y agendar tu clase de prueba.
        </p>
        <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
          <p className="text-xs font-semibold text-emerald-400">
            Revisa tu WhatsApp pronto
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsSuccess(false)}
          className="mt-6 cursor-pointer text-sm font-medium text-zinc-500 underline underline-offset-2 hover:text-zinc-300"
        >
          Registrar otro prospecto
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[2rem] border border-zinc-800 bg-zinc-900 shadow-[0_20px_80px_-20px_rgba(249,115,22,0.15)]">
      {/* Card header */}
      <div className="border-b border-zinc-800 bg-gradient-to-r from-orange-500/10 to-transparent px-6 py-5">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
          Registro gratuito
        </p>
        <h2 className="font-display mt-1 text-2xl font-bold uppercase tracking-tight text-white">
          Quiero informacion
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Sin compromiso. Te respondemos en menos de 24 horas.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-6" noValidate>
        {/* Name */}
        <div className="space-y-1.5">
          <label
            htmlFor="name"
            className="text-sm font-medium text-zinc-300"
          >
            Nombre{" "}
            <span className="text-red-400" aria-label="requerido">
              *
            </span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            value={fields.name}
            onChange={(e) => updateField("name", e.target.value)}
            autoComplete="given-name"
            placeholder="Tu nombre completo"
            aria-describedby={errors.name ? "name-error" : undefined}
            aria-invalid={Boolean(errors.name)}
            className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 text-sm text-white outline-none transition-colors duration-200 placeholder:text-zinc-600 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 aria-invalid:border-red-500"
          />
          <FieldError error={errors.name} />
        </div>

        {/* Phone */}
        <div className="space-y-1.5">
          <label
            htmlFor="phone"
            className="text-sm font-medium text-zinc-300"
          >
            Telefono (WhatsApp){" "}
            <span className="text-red-400" aria-label="requerido">
              *
            </span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={fields.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            autoComplete="tel"
            placeholder="10 digitos, ej. 5512345678"
            aria-describedby={errors.phone ? "phone-error" : undefined}
            aria-invalid={Boolean(errors.phone)}
            className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 text-sm text-white outline-none transition-colors duration-200 placeholder:text-zinc-600 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 aria-invalid:border-red-500"
          />
          <FieldError error={errors.phone} />
        </div>

        {/* Objective — visual card selection */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-zinc-300">
            Objetivo principal
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            {objectiveOptions.map((opt) => {
              const isSelected = fields.objective === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() =>
                    updateField("objective", isSelected ? "" : opt)
                  }
                  aria-pressed={isSelected}
                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center text-xs font-semibold transition-all duration-150 ${
                    isSelected
                      ? "border-orange-500 bg-orange-500/10 text-orange-400 ring-1 ring-orange-500/30"
                      : "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300"
                  }`}
                >
                  <span className="text-lg" aria-hidden="true">
                    {objectiveIcons[opt] ?? "•"}
                  </span>
                  <span className="leading-tight">{opt}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Schedule — pill selection */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-zinc-300">Horario preferido</p>
          <div className="flex flex-wrap gap-2">
            {scheduleOptions.map((opt) => {
              const isSelected = fields.schedule === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() =>
                    updateField("schedule", isSelected ? "" : opt)
                  }
                  aria-pressed={isSelected}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                    isSelected
                      ? "border-orange-500 bg-orange-500/10 text-orange-400"
                      : "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300"
                  }`}
                >
                  <span aria-hidden="true">{scheduleIcons[opt] ?? "•"}</span>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Message */}
        <div className="space-y-1.5">
          <label
            htmlFor="message"
            className="text-sm font-medium text-zinc-300"
          >
            Comentarios{" "}
            <span className="text-xs font-normal text-zinc-600">
              (opcional)
            </span>
          </label>
          <textarea
            id="message"
            name="message"
            rows={2}
            value={fields.message}
            onChange={(e) => updateField("message", e.target.value)}
            placeholder="Alguna lesion, condicion especial o pregunta..."
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm text-white outline-none transition-colors duration-200 placeholder:text-zinc-600 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10"
          />
        </div>

        {/* WhatsApp opt-in */}
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-700/60 bg-zinc-800/40 px-4 py-3 text-sm transition-colors duration-150 hover:bg-zinc-800">
          <input
            type="checkbox"
            checked={fields.whatsappOptIn}
            onChange={(e) => updateWhatsAppOptIn(e.target.checked)}
            className="mt-0.5 h-4 w-4 cursor-pointer rounded border-zinc-600 bg-zinc-700 text-orange-500 focus:ring-orange-500"
          />
          <span className="text-zinc-400">
            Acepto recibir informacion y seguimiento por{" "}
            <span className="font-semibold text-white">WhatsApp</span>
          </span>
        </label>

        {serverError ? (
          <div
            className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
            role="alert"
          >
            {serverError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-bold uppercase tracking-wide text-white transition-colors duration-200 hover:bg-orange-600 focus:outline-none focus:ring-4 focus:ring-orange-500/30 disabled:cursor-not-allowed disabled:bg-orange-500/40"
        >
          {isSubmitting ? (
            <>
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                />
              </svg>
              Enviando...
            </>
          ) : (
            "Quiero mi plan gratis"
          )}
        </button>

        <p className="text-center text-xs text-zinc-600">
          Sin compromiso. Respondemos en menos de 24 horas.
        </p>
      </form>
    </div>
  );
}
