create table if not exists public.follow_up_logs (
  id             uuid primary key default gen_random_uuid(),
  lead_id        uuid references public.leads (id) on delete cascade,
  lead_name      text,
  lead_phone     text,
  step_processed integer not null,
  message        text,
  event_type     text not null
                   check (event_type in (
                     'simulated_follow_up_sent',
                     'whatsapp_message_sent',
                     'whatsapp_message_failed'
                   )),
  executed_at    timestamptz not null default now()
);

create index if not exists follow_up_logs_lead_id_idx    on public.follow_up_logs (lead_id);
create index if not exists follow_up_logs_executed_at_idx on public.follow_up_logs (executed_at desc);
create index if not exists follow_up_logs_event_type_idx on public.follow_up_logs (event_type);
