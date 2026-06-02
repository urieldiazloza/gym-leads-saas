"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { leadStatusLabels, leadStatuses, type LeadStatus } from "@/lib/lead-types";

const selectRingClasses: Record<LeadStatus, string> = {
  new: "ring-blue-500/30 text-blue-400 focus:ring-blue-500/50",
  contacted: "ring-orange-500/30 text-orange-400 focus:ring-orange-500/50",
  won: "ring-emerald-500/30 text-emerald-400 focus:ring-emerald-500/50",
  lost: "ring-zinc-700 text-zinc-500 focus:ring-zinc-600",
};

export function LeadStatusSelect({
  leadId,
  initialStatus,
  slug,
}: {
  leadId: string;
  initialStatus: LeadStatus;
  slug: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<LeadStatus>(initialStatus);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  async function handleChange(nextStatus: LeadStatus) {
    setStatus(nextStatus);
    setMessage("");

    try {
      const response = await fetch(`/api/${slug}/leads/${leadId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const result = (await response.json()) as { success: boolean; message: string };

      if (response.status === 401) {
        setStatus(initialStatus);
        setMessage("Sesión expirada.");
        router.push(`/${slug}/admin/login?error=1`);
        return;
      }

      if (!response.ok || !result.success) {
        setStatus(initialStatus);
        setMessage("No se pudo actualizar.");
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
    <div className="space-y-1">
      <select
        value={status}
        onChange={(e) => void handleChange(e.target.value as LeadStatus)}
        disabled={isPending}
        aria-label="Cambiar estado del lead"
        className={`h-7 min-w-[8.5rem] cursor-pointer rounded-md bg-white/[0.04] px-2 text-xs font-medium outline-none ring-1 ring-inset transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${selectRingClasses[status]}`}
      >
        {leadStatuses.map((opt) => (
          <option key={opt} value={opt} className="bg-zinc-900 text-white">
            {leadStatusLabels[opt] ?? opt}
          </option>
        ))}
      </select>
      {(isPending || message) && (
        <p className="text-[10px] text-zinc-500">
          {isPending ? "Guardando..." : message}
        </p>
      )}
    </div>
  );
}
