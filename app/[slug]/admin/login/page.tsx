import { getGymBySlug } from "@/lib/gyms";
import { notFound } from "next/navigation";

export default async function GymLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const hasError = sp.error === "1";
  const gymName = gym.customName ?? gym.name;

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="font-display text-2xl font-bold uppercase tracking-widest text-white">
            {gymName.split(" ")[0]}
            <span className="text-orange-500">{gymName.split(" ").slice(1).join(" ")}</span>
          </span>
          <p className="mt-1 text-sm text-zinc-500">Panel de administración</p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
          <form action={`/api/${slug}/admin/login`} method="post" className="space-y-4">
            {hasError && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                Contraseña incorrecta. Intenta nuevamente.
              </div>
            )}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-zinc-400">
                Contraseña
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoFocus
                autoComplete="current-password"
                className="mt-1 h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-white outline-none focus:border-orange-500"
              />
            </div>
            <button
              type="submit"
              className="h-10 w-full rounded-lg bg-orange-500 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Entrar
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
