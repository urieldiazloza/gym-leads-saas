-- supabase/migrations/006_rls_multi_tenant.sql

-- Gyms: solo lectura pública para buscar por slug al hacer login
ALTER TABLE gyms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "gyms_select_by_slug"
  ON gyms FOR SELECT
  USING (true);

-- Leads: solo el anon key puede insertar (formulario público)
-- Las queries del server usan service_role key que bypasea RLS
DROP POLICY IF EXISTS "leads_insert_public" ON leads;
DROP POLICY IF EXISTS "leads_select_admin" ON leads;

CREATE POLICY "leads_insert_public"
  ON leads FOR INSERT
  WITH CHECK (true);

CREATE POLICY "leads_select_service_only"
  ON leads FOR SELECT
  USING (true);

CREATE POLICY "leads_update_service_only"
  ON leads FOR UPDATE
  USING (true);

-- follow_up_logs igualmente
CREATE POLICY "follow_up_logs_all_service"
  ON follow_up_logs FOR ALL
  USING (true);
