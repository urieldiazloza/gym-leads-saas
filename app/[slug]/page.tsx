import { getGymBySlug } from "@/lib/gyms";
import { LeadForm } from "@/app/ui/lead-form";
import { notFound } from "next/navigation";

export default async function GymLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const gymName = gym.customName ?? gym.name;

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <nav className="border-b border-zinc-800/60 px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="font-display text-xl font-bold uppercase tracking-widest">
            {gymName.split(" ")[0]}
            <span className="text-orange-500">{gymName.split(" ").slice(1).join(" ")}</span>
          </span>
          <a
            href="#form"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600"
          >
            Empieza gratis
          </a>
        </div>
      </nav>

      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-16 lg:grid-cols-2 lg:items-center lg:py-24">
        <div>
          <h1 className="font-display mt-6 text-6xl font-bold uppercase leading-[0.95] tracking-tight text-white sm:text-7xl">
            Empieza hoy,
            <span className="block text-orange-500">sin excusas.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-zinc-400">
            Registrate y un asesor te contacta por WhatsApp en menos de 24 horas.
          </p>
        </div>
        <div id="form">
          <LeadForm gymSlug={slug} />
        </div>
      </section>
    </main>
  );
}
