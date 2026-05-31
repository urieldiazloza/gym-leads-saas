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
    <form
      onSubmit={(e) => { void handleSubmit(e); }}
      className="mt-4 space-y-4"
    >
      {error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : null}

      <div>
        <label htmlFor="customName" className="block text-sm font-medium text-zinc-400">
          Nombre personalizado (opcional)
        </label>
        <input
          id="customName"
          name="customName"
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder={gymName}
          className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
        />
        <p className="mt-1 text-xs text-zinc-600">
          Se mostrará en la landing de tu gimnasio en lugar del nombre registrado.
        </p>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="h-9 rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
      >
        {saving ? "Guardando..." : saved ? "Guardado ✓" : "Guardar"}
      </button>
    </form>
  );
}
