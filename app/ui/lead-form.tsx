"use client";

import { useState } from "react";

import {
  emptyLeadPayload,
  validateLeadPayload,
  type LeadApiResponse,
  type LeadFieldErrors,
  type LeadPayload,
} from "@/lib/leads";

function FieldError({ error }: { error?: string }) {
  if (!error) {
    return null;
  }

  return <p className="text-sm text-red-600">{error}</p>;
}

function SubmitButton({ pending }: { pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
    >
      {pending ? "Enviando..." : "Quiero informacion"}
    </button>
  );
}

export function LeadForm() {
  const [fields, setFields] = useState<LeadPayload>(emptyLeadPayload);
  const [errors, setErrors] = useState<LeadFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [message, setMessage] = useState("");

  function updateField(
    field: Exclude<keyof LeadPayload, "whatsappOptIn">,
    value: string,
  ) {
    setFields((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function updateWhatsAppOptIn(value: boolean) {
    setFields((current) => ({
      ...current,
      whatsappOptIn: value,
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateLeadPayload(fields);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setIsSuccess(false);
      setMessage("Revisa los campos marcados e intenta nuevamente.");
      return;
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(fields),
      });

      const result = (await response.json()) as LeadApiResponse;

      if (!response.ok || !result.success) {
        setErrors(result.errors ?? {});
        setIsSuccess(false);
        setMessage(result.message || "No se pudo guardar el lead.");
        return;
      }

      setFields(emptyLeadPayload);
      setErrors({});
      setIsSuccess(true);
      setMessage(result.message || "Lead recibido correctamente.");
    } catch {
      setIsSuccess(false);
      setMessage("Ocurrio un error inesperado. Intenta nuevamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-[0_20px_80px_-30px_rgba(0,0,0,0.25)] sm:p-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-orange-600">
          Formulario
        </p>
        <h2 className="mt-3 text-2xl font-semibold text-zinc-950">
          Solicita mas informacion
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Dejanos tus datos y te ayudamos a encontrar el plan ideal para ti.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium text-zinc-800">
            Nombre
          </label>
          <input
            id="name"
            name="name"
            type="text"
            value={fields.name}
            onChange={(event) => updateField("name", event.target.value)}
            required
            className="h-12 w-full rounded-xl border border-zinc-300 px-4 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            placeholder="Tu nombre"
          />
          <FieldError error={errors.name} />
        </div>

        <div className="space-y-2">
          <label htmlFor="phone" className="text-sm font-medium text-zinc-800">
            Telefono
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={fields.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            required
            className="h-12 w-full rounded-xl border border-zinc-300 px-4 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            placeholder="Tu telefono"
          />
          <FieldError error={errors.phone} />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="objective"
            className="text-sm font-medium text-zinc-800"
          >
            Objetivo
          </label>
          <input
            id="objective"
            name="objective"
            type="text"
            value={fields.objective}
            onChange={(event) => updateField("objective", event.target.value)}
            className="h-12 w-full rounded-xl border border-zinc-300 px-4 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            placeholder="Bajar peso, ganar masa, mejorar condicion..."
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="schedule"
            className="text-sm font-medium text-zinc-800"
          >
            Horario
          </label>
          <input
            id="schedule"
            name="schedule"
            type="text"
            value={fields.schedule}
            onChange={(event) => updateField("schedule", event.target.value)}
            className="h-12 w-full rounded-xl border border-zinc-300 px-4 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            placeholder="Mananas, tardes o noches"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="message"
            className="text-sm font-medium text-zinc-800"
          >
            Mensaje
          </label>
          <textarea
            id="message"
            name="message"
            rows={4}
            value={fields.message}
            onChange={(event) => updateField("message", event.target.value)}
            className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            placeholder="Cuentanos algo mas sobre lo que buscas"
          />
        </div>

        <label className="flex items-start gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={fields.whatsappOptIn}
            onChange={(event) => updateWhatsAppOptIn(event.target.checked)}
            className="mt-1 h-4 w-4 rounded border-zinc-300 text-orange-500 focus:ring-orange-400"
          />
          <span>Acepto recibir informacion y seguimiento por WhatsApp</span>
        </label>

        <SubmitButton pending={isSubmitting} />

        <p
          aria-live="polite"
          className={`text-sm ${isSuccess ? "text-emerald-600" : "text-zinc-600"}`}
        >
          {message || "Respondemos normalmente en menos de 24 horas."}
        </p>
      </form>
    </div>
  );
}
