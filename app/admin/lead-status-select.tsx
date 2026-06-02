"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { leadStatusLabels, leadStatuses, type LeadStatus } from "@/lib/lead-types";

const selectColorClasses: Record<LeadStatus, string> = {
  new: "border-blue-300 focus:border-blue-400 focus:ring-blue-100",
  contacted: "border-orange-300 focus:border-orange-400 focus:ring-orange-100",
  won: "border-emerald-300 focus:border-emerald-400 focus:ring-emerald-100",
  lost: "border-zinc-300 focus:border-zinc-400 focus:ring-zinc-100",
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const result = (await response.json()) as {
        success: boolean;
        message: string;
      };

      if (response.status === 401) {
        setStatus(initialStatus);
        setMessage("Sesion expirada.");
        router.push("/admin/login?error=1");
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
        onChange={(e) => {
          void handleChange(e.target.value as LeadStatus);
        }}
        disabled={isPending}
        aria-label="Cambiar estado del lead"
        className={`h-9 min-w-[9rem] cursor-pointer rounded-lg border bg-white px-2.5 text-xs font-medium text-zinc-900 outline-none transition-colors duration-200 focus:ring-4 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:opacity-60 ${selectColorClasses[status]}`}
      >
        {leadStatuses.map((opt) => (
          <option key={opt} value={opt}>
            {leadStatusLabels[opt] ?? opt}
          </option>
        ))}
      </select>
      <p className="min-h-4 text-xs text-zinc-400">
        {isPending ? "Guardando..." : message}
      </p>
    </div>
  );
}
