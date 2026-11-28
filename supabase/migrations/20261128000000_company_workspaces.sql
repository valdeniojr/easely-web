create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  logo_path text,
  primary_color text not null default '#6938ef' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  early_discount_percent numeric(5,2) not null default 0 check (early_discount_percent between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

insert into public.companies (owner_id, name, early_discount_percent)
select profile.id, 'Minha empresa', profile.early_discount_percent
from public.profiles as profile;

alter table public.students add column company_id uuid;
update public.students as student
set company_id = company.id
from public.companies as company
where company.owner_id = student.owner_id;
alter table public.students alter column company_id set not null;
alter table public.students add constraint students_id_company_key unique (id, company_id);
alter table public.students add constraint students_company_owner_fk
  foreign key (company_id, owner_id) references public.companies(id, owner_id) on delete cascade;

alter table public.monthly_charges add column company_id uuid;
update public.monthly_charges as charge
set company_id = student.company_id
from public.students as student
where student.id = charge.student_id and student.owner_id = charge.owner_id;
alter table public.monthly_charges alter column company_id set not null;
alter table public.monthly_charges add constraint monthly_charges_id_company_key unique (id, company_id);
alter table public.monthly_charges add constraint monthly_charges_student_company_fk
  foreign key (student_id, company_id) references public.students(id, company_id) on delete restrict;

alter table public.email_reminder_logs add column company_id uuid;
update public.email_reminder_logs as reminder
set company_id = charge.company_id
from public.monthly_charges as charge
where charge.id = reminder.charge_id and charge.owner_id = reminder.owner_id;
alter table public.email_reminder_logs alter column company_id set not null;
alter table public.email_reminder_logs add constraint email_reminder_charge_company_fk
  foreign key (charge_id, company_id) references public.monthly_charges(id, company_id) on delete cascade;

create index students_company_active_name_idx on public.students(company_id, active, full_name);
create index monthly_charges_company_due_idx on public.monthly_charges(company_id, due_date);
create index email_reminder_logs_company_day_idx on public.email_reminder_logs(company_id, reminder_date desc);

drop policy "Students are private to their owner" on public.students;
create policy "Students are private to their company owner"
  on public.students for all to authenticated
  using (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = (select auth.uid())));

drop policy "Charges are private to their owner" on public.monthly_charges;
create policy "Charges are private to their company owner"
  on public.monthly_charges for all to authenticated
  using (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = (select auth.uid())));

drop policy "Reminder logs are private to their owner" on public.email_reminder_logs;
create policy "Reminder logs are private to their company owner"
  on public.email_reminder_logs for all to authenticated
  using (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = (select auth.uid())));

alter table public.companies enable row level security;
grant select, insert, update on public.companies to authenticated;
create policy "Companies are private to their owner"
  on public.companies for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create function public.create_initial_company_for_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.companies(owner_id, name, early_discount_percent)
  values (new.id, 'Minha empresa', new.early_discount_percent);
  return new;
end;
$$;
revoke all on function public.create_initial_company_for_profile() from public, anon, authenticated;
create trigger on_profile_created_company
  after insert on public.profiles
  for each row execute procedure public.create_initial_company_for_profile();

create or replace function public.update_student_and_charges(
  p_student_id uuid,
  p_full_name text,
  p_email text,
  p_monthly_amount_cents integer,
  p_due_day integer
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_owner_id uuid := auth.uid();
  current_discount_percent numeric(5, 2);
  updated_student jsonb;
  today_in_brazil date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if current_owner_id is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if p_full_name is null or char_length(btrim(p_full_name)) not between 2 and 160 then
    raise exception 'Invalid student name' using errcode = '22023';
  end if;
  if p_email is null or char_length(btrim(p_email)) not between 3 and 254
    or btrim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid student email' using errcode = '22023';
  end if;
  if p_monthly_amount_cents is null or p_monthly_amount_cents <= 0 then
    raise exception 'Invalid monthly amount' using errcode = '22023';
  end if;
  if p_due_day is null or p_due_day not between 1 and 31 then
    raise exception 'Invalid due day' using errcode = '22023';
  end if;

  select company.early_discount_percent
  into current_discount_percent
  from public.students as student
  join public.companies as company on company.id = student.company_id
  where student.id = p_student_id and student.owner_id = current_owner_id
    and company.owner_id = current_owner_id;
  if not found then
    raise exception 'Student not found' using errcode = 'P0002';
  end if;

  update public.students as student
  set full_name = btrim(p_full_name), email = lower(btrim(p_email)),
      monthly_amount_cents = p_monthly_amount_cents, due_day = p_due_day, updated_at = now()
  where student.id = p_student_id and student.owner_id = current_owner_id
  returning jsonb_build_object(
    'id', student.id, 'full_name', student.full_name, 'email', student.email,
    'monthly_amount_cents', student.monthly_amount_cents, 'due_day', student.due_day
  ) into updated_student;

  with recalculated as (
    select charge.id,
      (date_trunc('month', charge.reference_month)::date
        + least(p_due_day, extract(day from (date_trunc('month', charge.reference_month) + interval '1 month - 1 day'))::integer) - 1)::date as next_due_date,
      charge.paid_at
    from public.monthly_charges as charge
    where charge.student_id = p_student_id and charge.owner_id = current_owner_id
  ), with_discounts as (
    select recalculated.id, recalculated.next_due_date,
      case
        when (recalculated.paid_at is not null and (recalculated.paid_at at time zone 'America/Sao_Paulo')::date < recalculated.next_due_date)
          or (recalculated.paid_at is null and recalculated.next_due_date > today_in_brazil)
        then round(p_monthly_amount_cents::numeric * current_discount_percent / 100)::integer
        else 0
      end as next_discount_cents
    from recalculated
  )
  update public.monthly_charges as charge
  set base_amount_cents = p_monthly_amount_cents,
      due_date = with_discounts.next_due_date,
      early_discount_percent = current_discount_percent,
      discount_amount_cents = with_discounts.next_discount_cents,
      amount_due_cents = p_monthly_amount_cents - with_discounts.next_discount_cents,
      updated_at = now()
  from with_discounts
  where charge.id = with_discounts.id;
  return updated_student;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-logos', 'company-logos', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Company owners can upload logos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'company-logos' and exists (
    select 1 from public.companies c
    where c.id::text = (storage.foldername(storage.objects.name))[1] and c.owner_id = (select auth.uid())
  ));
create policy "Company owners can update logos"
  on storage.objects for update to authenticated
  using (bucket_id = 'company-logos' and exists (
    select 1 from public.companies c
    where c.id::text = (storage.foldername(storage.objects.name))[1] and c.owner_id = (select auth.uid())
  ))
  with check (bucket_id = 'company-logos' and exists (
    select 1 from public.companies c
    where c.id::text = (storage.foldername(storage.objects.name))[1] and c.owner_id = (select auth.uid())
  ));
create policy "Company owners can delete logos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'company-logos' and exists (
    select 1 from public.companies c
    where c.id::text = (storage.foldername(storage.objects.name))[1] and c.owner_id = (select auth.uid())
  ));
