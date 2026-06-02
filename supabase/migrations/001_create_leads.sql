create table if not exists public.leads (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  phone             text not null,
  objective         text,
  schedule          text,
  message           text,
  status            text not null default 'new'
                      check (status in ('new', 'contacted', 'won', 'lost')),
  whatsapp_opt_in   boolean not null default false,
  follow_up_step    integer not null default 0,
  last_contacted_at timestamptz,
  next_follow_up_at timestamptz,
  created_at        timestamptz not null default now()
);

create index if not exists leads_status_idx         on public.leads (status);
create index if not exists leads_created_at_idx     on public.leads (created_at desc);
create index if not exists leads_follow_up_step_idx on public.leads (follow_up_step);
create index if not exists leads_next_follow_up_idx on public.leads (next_follow_up_at)
  where next_follow_up_at is not null;
