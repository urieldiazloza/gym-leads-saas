"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { leadStatuses, type LeadStatus } from "@/lib/leads";

const labels: Record<LeadStatus, string> = {
  new: "new",
  contacted: "contacted",
  won: "won",
  lost: "lost",
};

export function LeadStatusSelect({
  leadId,
  initialStatus,
}: {
  leadId: string;
  initialStatus: LeadStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<LeadStatus>(initialStatus);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  async function handleChange(nextStatus: LeadStatus) {
    setStatus(nextStatus);
    setMessage("");

    try {
      const response = await fetch(`/api/leads/${leadId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const result = (await response.json()) as { success: boolean; message: string };

      if (response.status === 401) {
        setStatus(initialStatus);
        setMessage("Tu sesion expiro. Inicia sesion nuevamente.");
        router.push("/admin/login?error=1");
        return;
      }

      if (!response.ok || !result.success) {
        setStatus(initialStatus);
        setMessage(result.message || "No se pudo actualizar.");
        return;
      }

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setStatus(initialStatus);
      setMessage("No se pudo actualizar.");
    }
  }

  return (
    <div className="space-y-2">
      <select
        value={status}
        onChange={(event) => {
          void handleChange(event.target.value as LeadStatus);
        }}
        disabled={isPending}
        className="h-10 min-w-32 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-zinc-100"
      >
        {leadStatuses.map((option) => (
          <option key={option} value={option}>
            {labels[option]}
          </option>
        ))}
      </select>
      <p className="min-h-5 text-xs text-zinc-500">{isPending ? "Guardando..." : message}</p>
    </div>
  );
}
