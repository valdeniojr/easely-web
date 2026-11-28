alter table public.monthly_charges
  add constraint monthly_charges_id_owner_key unique (id, owner_id);

create table public.whatsapp_reminder_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  charge_id uuid not null,
  reminder_date date not null,
  status text not null check (status in ('sending', 'sent', 'failed')),
  provider_message_id text,
  error_code text,
  attempted_at timestamptz not null default now(),
  sent_at timestamptz,
  constraint whatsapp_reminder_charge_owner_fk
    foreign key (charge_id, owner_id)
    references public.monthly_charges(id, owner_id)
    on delete cascade,
  constraint whatsapp_reminder_once_per_charge_day
    unique (charge_id, reminder_date)
);

create index whatsapp_reminder_logs_owner_day_idx
  on public.whatsapp_reminder_logs (owner_id, reminder_date desc);

alter table public.whatsapp_reminder_logs enable row level security;

grant select, insert, update on public.whatsapp_reminder_logs to authenticated;

create policy "Reminder logs are private to their owner"
  on public.whatsapp_reminder_logs for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
