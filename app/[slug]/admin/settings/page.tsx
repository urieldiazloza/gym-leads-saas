import { getGymBySlug } from "@/lib/gyms";
import { notFound } from "next/navigation";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto max-w-2xl px-6 py-12">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold">Configuración</h1>
          <a
            href={`/${slug}/admin`}
            className="text-sm text-zinc-500 hover:text-zinc-300"
          >
            ← Volver al panel
          </a>
        </div>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="font-semibold text-zinc-200">Información del gimnasio</h2>
          <SettingsForm
            slug={slug}
            initialCustomName={gym.customName ?? ""}
            gymName={gym.name}
          />
        </section>

        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="font-semibold text-zinc-200">Estado del plan</h2>
          <div className="mt-3 flex items-center gap-3">
            <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-400">
              {gym.plan === "trial"
                ? "Trial"
                : gym.plan === "basic"
                  ? "Basic"
                  : gym.plan === "pro"
                    ? "Pro"
                    : "Cancelado"}
            </span>
            {gym.plan === "trial" ? (
              <p className="text-sm text-zinc-500">
                Vence:{" "}
                {new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(
                  new Date(gym.trialEndsAt),
                )}
              </p>
            ) : null}
          </div>
          <a
            href={`/${slug}/admin/billing`}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-orange-500 px-4 text-sm font-semibold text-orange-400 hover:bg-orange-500/10"
          >
            Gestionar plan →
          </a>
        </section>
      </div>
    </main>
  );
}
