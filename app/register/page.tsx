"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

type FormState = {
  name: string;
  slug: string;
  ownerEmail: string;
  password: string;
};

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>({
    name: "",
    slug: "",
    ownerEmail: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const name = e.target.value;
    setForm((prev) => ({ ...prev, name, slug: slugify(name) }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setServerError("");
    setErrors({});

    try {
      const res = await fetch("/api/gyms/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = (await res.json()) as {
        success: boolean;
        errors?: Record<string, string>;
        message?: string;
        redirectTo?: string;
      };

      if (!data.success) {
        if (data.errors) setErrors(data.errors);
        if (data.message) setServerError(data.message);
        return;
      }

      router.push(data.redirectTo ?? "/");
    } catch {
      setServerError("Ocurrió un error. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="font-display text-2xl font-bold uppercase tracking-widest text-white">
            Gym<span className="text-orange-500">Leads</span>
          </span>
          <h1 className="mt-4 text-xl font-semibold text-white">
            Crea tu cuenta — 14 días gratis
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Sin tarjeta de crédito. Cancela cuando quieras.
          </p>
        </div>

        <form
          onSubmit={(e) => { void handleSubmit(e); }}
          className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
        >
          {serverError ? (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {serverError}
            </div>
          ) : null}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-zinc-400">
              Nombre del gimnasio
            </label>
            <input
              id="name"
              type="text"
              value={form.name}
              onChange={handleNameChange}
              placeholder="FitZone Monterrey"
              className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-red-400">{errors.name}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="slug" className="block text-sm font-medium text-zinc-400">
              Identificador único (URL)
            </label>
            <div className="mt-1 flex items-center rounded-lg border border-zinc-700 bg-zinc-800 px-3 focus-within:border-orange-500">
              <span className="text-xs text-zinc-600">gymleads.app/</span>
              <input
                id="slug"
                type="text"
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: e.target.value.toLowerCase() }))
                }
                placeholder="fitzone-mty"
                className="h-10 flex-1 bg-transparent text-sm text-white outline-none"
              />
            </div>
            {errors.slug ? (
              <p className="mt-1 text-xs text-red-400">{errors.slug}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="ownerEmail" className="block text-sm font-medium text-zinc-400">
              Email del administrador
            </label>
            <input
              id="ownerEmail"
              type="email"
              value={form.ownerEmail}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, ownerEmail: e.target.value }))
              }
              placeholder="admin@fitzone.mx"
              className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
            />
            {errors.ownerEmail ? (
              <p className="mt-1 text-xs text-red-400">{errors.ownerEmail}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-zinc-400">
              Contraseña del panel
            </label>
            <input
              id="password"
              type="password"
              value={form.password}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, password: e.target.value }))
              }
              placeholder="Mínimo 8 caracteres"
              className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
            />
            {errors.password ? (
              <p className="mt-1 text-xs text-red-400">{errors.password}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-lg bg-orange-500 text-sm font-bold text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
          >
            {loading ? "Creando cuenta..." : "Crear cuenta gratis →"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-zinc-600">
          Al registrarte aceptas los{" "}
          <a href="#" className="text-zinc-500 underline">
            términos de uso
          </a>
          .
        </p>
      </div>
    </main>
  );
}
