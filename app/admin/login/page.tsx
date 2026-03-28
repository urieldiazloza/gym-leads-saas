export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const hasError = params.error === "1";

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12">
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center">
        <div className="w-full rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="space-y-2">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-orange-600">
              Admin
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
              Iniciar sesion
            </h1>
            <p className="text-sm text-zinc-600">
              Ingresa la clave del panel para administrar leads y seguimientos.
            </p>
          </div>

          <form action="/api/admin/login" method="post" className="mt-8 space-y-5">
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-zinc-800">
                Clave de acceso
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="h-12 w-full rounded-xl border border-zinc-300 px-4 text-sm text-zinc-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                placeholder="Tu clave admin"
              />
            </div>

            {hasError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                La clave es incorrecta o tu sesion ya no es valida.
              </div>
            ) : null}

            <button
              type="submit"
              className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              Entrar al panel
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
