-- Habilitar RLS en ambas tablas
alter table public.leads          enable row level security;
alter table public.follow_up_logs enable row level security;

-- =====================================================================
-- leads
-- El anon key (Next.js server-side) puede insertar leads nuevos
-- y leer / actualizar leads existentes.
-- No se permite borrar desde el cliente.
-- =====================================================================

-- Insertar (formulario publico -> POST /api/leads)
create policy "leads: anon puede insertar"
  on public.leads
  for insert
  to anon
  with check (true);

-- Leer (dashboard admin -> getLeads, getAdminMetrics)
create policy "leads: anon puede leer"
  on public.leads
  for select
  to anon
  using (true);

-- Actualizar status y campos de follow-up
create policy "leads: anon puede actualizar"
  on public.leads
  for update
  to anon
  using (true)
  with check (true);

-- =====================================================================
-- follow_up_logs
-- El anon key puede insertar logs y leerlos.
-- No se permite borrar desde el cliente.
-- =====================================================================

create policy "follow_up_logs: anon puede insertar"
  on public.follow_up_logs
  for insert
  to anon
  with check (true);

create policy "follow_up_logs: anon puede leer"
  on public.follow_up_logs
  for select
  to anon
  using (true);
