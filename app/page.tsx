import { LeadForm } from "@/app/ui/lead-form";

const benefits = [
  "Captura interesados desde campañas, redes y tráfico orgánico.",
  "Centraliza la información clave antes de contactar al prospecto.",
  "Reduce el tiempo entre el interés y el seguimiento comercial.",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#f97316_0,_#fff7ed_30%,_#ffffff_68%)]">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 py-16 lg:flex-row lg:items-center lg:px-10 lg:py-24">
        <div className="max-w-2xl flex-1">
          <span className="inline-flex rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-sm font-medium text-orange-700">
            MVP de captacion para gimnasios
          </span>

          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
            Convierte visitas en leads listos para agendar una prueba.
          </h1>

          <p className="mt-5 max-w-xl text-lg leading-8 text-zinc-600">
            Una landing simple para captar personas interesadas en entrenar,
            entender su objetivo y facilitar el seguimiento comercial del
            gimnasio.
          </p>

          <div className="mt-8 grid gap-3 text-sm text-zinc-700 sm:grid-cols-1">
            {benefits.map((benefit) => (
              <div
                key={benefit}
                className="rounded-2xl border border-zinc-200 bg-white/80 px-4 py-3 shadow-sm backdrop-blur"
              >
                {benefit}
              </div>
            ))}
          </div>
        </div>

        <div className="w-full max-w-xl flex-1">
          <LeadForm />
        </div>
      </section>
    </main>
  );
}
