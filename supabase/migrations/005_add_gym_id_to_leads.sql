-- supabase/migrations/005_add_gym_id_to_leads.sql
ALTER TABLE leads
  ADD COLUMN gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

ALTER TABLE follow_up_logs
  ADD COLUMN gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

CREATE INDEX leads_gym_id_idx ON leads (gym_id);
CREATE INDEX follow_up_logs_gym_id_idx ON follow_up_logs (gym_id);
