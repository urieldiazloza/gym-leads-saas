"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type FollowUpRunResponse = {
  success: boolean;
  message: string;
  processedCount?: number;
  failedCount?: number;
  deliveryMode?: "simulated" | "live";
  processed?: Array<{
    leadId: string;
    name: string;
    phone: string;
    stepProcessed: number;
    message: string;
    deliveryMode: "simulated" | "live";
    eventType: string;
  }>;
  failed?: Array<{
    leadId: string;
    name: string;
    phone: string;
    stepProcessed: number;
    message: string;
    errorMessage: string;
    deliveryMode: "simulated" | "live";
    eventType: string;
  }>;
};

export function FollowUpRunner() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<FollowUpRunResponse | null>(null);
  const [error, setError] = useState("");

  async function handleRun() {
    setIsLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/follow-up", {
        method: "POST",
      });

      const data = (await response.json()) as FollowUpRunResponse;

      if (response.status === 401) {
        setError("Tu sesion expiro. Inicia sesion nuevamente.");
        router.push("/admin/login?error=1");
        return;
      }

      if (!response.ok || !data.success) {
        setError(data.message || "No se pudo ejecutar el seguimiento.");
        return;
      }

      setResult(data);
      router.refresh();
    } catch {
      setError("Ocurrio un error al ejecutar el seguimiento.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-zinc-950">
            Seguimiento manual
          </h2>
          <p className="text-sm text-zinc-600">
            Ejecuta el seguimiento manual en modo simulado o live segun tu configuracion actual.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void handleRun();
          }}
          disabled={isLoading}
          className="inline-flex h-11 items-center justify-center rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
        >
          {isLoading ? "Procesando..." : "Procesar seguimientos"}
        </button>
      </div>

      {error ? (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <p className="font-medium">{result.message}</p>
            <p className="mt-1">Modo: {result.deliveryMode ?? "simulated"}</p>
            <p className="mt-1">Leads procesados: {result.processedCount ?? 0}</p>
            <p className="mt-1">Fallos: {result.failedCount ?? 0}</p>
          </div>

          {result.processed && result.processed.length > 0 ? (
            <div className="space-y-3">
              {result.processed.map((item) => (
                <div
                  key={item.leadId}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-4"
                >
                  <div className="flex flex-col gap-1 text-sm text-zinc-700 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                    <span className="font-semibold text-zinc-950">{item.name}</span>
                    <span>{item.phone}</span>
                    <span className="rounded-full bg-orange-100 px-2 py-1 text-xs font-medium text-orange-700">
                      Step {item.stepProcessed}
                    </span>
                    <span className="rounded-full bg-zinc-200 px-2 py-1 text-xs font-medium text-zinc-700">
                      {item.eventType}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-zinc-600">{item.message}</p>
                </div>
              ))}
            </div>
          ) : null}

          {result.failed && result.failed.length > 0 ? (
            <div className="space-y-3">
              {result.failed.map((item) => (
                <div
                  key={item.leadId}
                  className="rounded-2xl border border-red-200 bg-red-50 px-4 py-4"
                >
                  <div className="flex flex-col gap-1 text-sm text-red-700 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                    <span className="font-semibold text-red-900">{item.name}</span>
                    <span>{item.phone}</span>
                    <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700">
                      Step {item.stepProcessed}
                    </span>
                    <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700">
                      {item.eventType}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-red-700">{item.errorMessage}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
