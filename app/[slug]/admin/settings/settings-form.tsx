"use client";

import { useState } from "react";

type Props = {
  slug: string;
  initialCustomName: string;
  gymName: string;
};

export function SettingsForm({ slug, initialCustomName, gymName }: Props) {
  const [customName, setCustomName] = useState(initialCustomName);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const res = await fetch(`/api/${slug}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customName }),
      });

      if (res.status === 401) {
        window.location.href = `/${slug}/admin/login`;
        return;
      }

      if (!res.ok) {
        setError("No se pudo guardar. Intenta de nuevo.");
        return;
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Error de red. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => { void handleSubmit(e); }} className="space-y-4">
      {error ? (
        <div className="rounded-lg bg-red-500/5 px-4 py-3 ring-1 ring-inset ring-red-500/20">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      ) : null}

      <div>
        <label htmlFor="customName" className="block text-sm font-medium text-zinc-300">
          Nombre personalizado
          <span className="ml-1.5 text-xs font-normal text-zinc-600">(opcional)</span>
        </label>
        <input
          id="customName"
          name="customName"
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder={gymName}
          className="mt-1.5 h-10 w-full rounded-lg bg-white/[0.04] px-3 text-sm text-white placeholder:text-zinc-600 outline-none ring-1 ring-inset ring-white/[0.08] transition-all focus:ring-orange-500/40"
        />
        <p className="mt-1.5 text-xs text-zinc-600">
          Se mostrará en la landing de tu gimnasio en lugar del nombre registrado.
        </p>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? (
          <>
            <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
            Guardando...
          </>
        ) : saved ? (
          <>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
            Guardado
          </>
        ) : (
          "Guardar cambios"
        )}
      </button>
    </form>
  );
}
