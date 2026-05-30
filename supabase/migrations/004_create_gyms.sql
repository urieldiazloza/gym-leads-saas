-- supabase/migrations/004_create_gyms.sql
CREATE TABLE gyms (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT        NOT NULL,
  slug           TEXT        UNIQUE NOT NULL,
  owner_email    TEXT        NOT NULL,
  password_hash  TEXT        NOT NULL,
  plan           TEXT        NOT NULL DEFAULT 'trial'
                             CHECK (plan IN ('trial', 'basic', 'pro', 'cancelled')),
  trial_ends_at  TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
  stripe_customer_id      TEXT,
  stripe_subscription_id  TEXT,
  whatsapp_mode  TEXT        NOT NULL DEFAULT 'simulated'
                             CHECK (whatsapp_mode IN ('simulated', 'live')),
  whatsapp_api_url          TEXT,
  whatsapp_api_token        TEXT,
  whatsapp_phone_number_id  TEXT,
  custom_name    TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX gyms_slug_idx ON gyms (slug);
CREATE INDEX gyms_owner_email_idx ON gyms (owner_email);
