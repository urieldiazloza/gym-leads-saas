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

export function FollowUpRunner({ slug }: { slug: string }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<FollowUpRunResponse | null>(null);
  const [error, setError] = useState("");

  async function handleRun() {
    setIsLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`/api/${slug}/follow-up`, {
        method: "POST",
      });

      const data = (await response.json()) as FollowUpRunResponse;

      if (response.status === 401) {
        setError("Tu sesión expiró. Inicia sesión nuevamente.");
        router.push(`/${slug}/admin/login?error=1`);
        return;
      }

      if (!response.ok || !data.success) {
        setError(data.message || "No se pudo ejecutar el seguimiento.");
        return;
      }

      setResult(data);
      router.refresh();
    } catch {
      setError("Ocurrió un error al ejecutar el seguimiento.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-zinc-200">Seguimiento manual</h2>
          <p className="text-sm text-zinc-500">
            Ejecuta el seguimiento en modo simulado o live según tu configuración.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRun()}
          disabled={isLoading}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-orange-500 px-5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
        >
          {isLoading ? "Procesando..." : "Procesar seguimientos"}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <p className="font-medium">{result.message}</p>
          <p className="mt-1 text-zinc-400">Modo: {result.deliveryMode ?? "simulated"}</p>
          <p className="text-zinc-400">Procesados: {result.processedCount ?? 0} · Fallos: {result.failedCount ?? 0}</p>
        </div>
      )}
    </section>
  );
}
