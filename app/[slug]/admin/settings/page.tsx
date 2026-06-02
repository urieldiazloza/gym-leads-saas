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

  const planLabels: Record<string, string> = {
    trial: "Trial",
    basic: "Basic",
    pro: "Pro",
    cancelled: "Cancelado",
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        {/* Page header */}
        <div className="border-b border-white/[0.05] pb-5">
          <h1 className="font-display text-2xl font-bold text-white">Configuración</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Personaliza la información de tu gimnasio
          </p>
        </div>

        <div className="mt-6 space-y-4">
          {/* Gym info */}
          <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
            <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
              <h2 className="text-sm font-semibold text-white">Información del gimnasio</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Datos visibles para tus prospectos en la landing page
              </p>
            </div>
            <div className="px-5 py-5">
              <SettingsForm
                slug={slug}
                initialCustomName={gym.customName ?? ""}
                gymName={gym.name}
              />
            </div>
          </div>

          {/* Plan status */}
          <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]">
            <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-4">
              <h2 className="text-sm font-semibold text-white">Plan activo</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Tu suscripción y estado de facturación
              </p>
            </div>
            <div className="px-5 py-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-md bg-orange-500/10 px-2.5 py-1 text-xs font-bold text-orange-400">
                  {planLabels[gym.plan] ?? gym.plan}
                </span>
                {gym.plan === "trial" ? (
                  <p className="text-sm text-zinc-500">
                    Vence:{" "}
                    <span className="text-zinc-300">
                      {new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(
                        new Date(gym.trialEndsAt),
                      )}
                    </span>
                  </p>
                ) : null}
              </div>
              <a
                href={`/${slug}/admin/billing`}
                className="mt-4 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-orange-500/30 px-4 text-sm font-semibold text-orange-400 transition-colors hover:bg-orange-500/10"
              >
                Gestionar plan
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
