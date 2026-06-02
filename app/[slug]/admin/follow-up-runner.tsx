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
      const response = await fetch(`/api/${slug}/follow-up`, { method: "POST" });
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
    <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
      <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Seguimiento manual</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Ejecuta el ciclo de seguimiento en modo simulado o live según tu configuración.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={isLoading}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
                Procesando...
              </>
            ) : (
              <>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                </svg>
                Procesar seguimientos
              </>
            )}
          </button>
        </div>
      </div>

      {(error || result) && (
        <div className="px-5 py-4">
          {error && (
            <div className="rounded-lg bg-red-500/5 px-4 py-3 ring-1 ring-inset ring-red-500/20">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}
          {result && (
            <div className="rounded-lg bg-emerald-500/5 px-4 py-3 ring-1 ring-inset ring-emerald-500/20">
              <p className="text-sm font-semibold text-emerald-400">{result.message}</p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-500">
                <span>
                  Modo:{" "}
                  <span className="text-zinc-300">{result.deliveryMode ?? "simulated"}</span>
                </span>
                <span>
                  Procesados:{" "}
                  <span className="text-zinc-300">{result.processedCount ?? 0}</span>
                </span>
                <span>
                  Fallos:{" "}
                  <span className="text-zinc-300">{result.failedCount ?? 0}</span>
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
