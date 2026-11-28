create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  early_discount_percent numeric(5,2) not null default 0 check (early_discount_percent between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table public.students (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 160),
  phone text not null check (char_length(btrim(phone)) between 8 and 32),
  monthly_amount_cents integer not null check (monthly_amount_cents > 0),
  due_day smallint not null check (due_day between 1 and 31),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create index students_owner_active_name_idx
  on public.students (owner_id, active, full_name);

create table public.monthly_charges (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null,
  reference_month date not null check (extract(day from reference_month) = 1),
  base_amount_cents integer not null check (base_amount_cents > 0),
  due_date date not null,
  early_discount_percent numeric(5,2) not null default 0 check (early_discount_percent between 0 and 100),
  discount_amount_cents integer not null default 0 check (discount_amount_cents >= 0 and discount_amount_cents <= base_amount_cents),
  amount_due_cents integer not null check (amount_due_cents > 0 and amount_due_cents <= base_amount_cents),
  paid_at timestamptz,
  payment_method text check (payment_method in ('manual', 'gateway')),
  payment_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint monthly_charges_student_owner_fk
    foreign key (student_id, owner_id) references public.students(id, owner_id) on delete restrict,
  constraint monthly_charges_one_per_month unique (student_id, reference_month),
  constraint monthly_charges_payment_consistency check (
    (paid_at is null and payment_method is null) or
    (paid_at is not null and payment_method is not null)
  )
);

create index monthly_charges_owner_due_idx
  on public.monthly_charges (owner_id, due_date);
create index monthly_charges_student_month_idx
  on public.monthly_charges (student_id, reference_month desc);

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.monthly_charges enable row level security;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update on public.monthly_charges to authenticated;

create policy "Profiles are private to their owner"
  on public.profiles for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Students are private to their owner"
  on public.students for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Charges are private to their owner"
  on public.monthly_charges for all to authenticated
  using (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.students s
      where s.id = student_id and s.owner_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.students s
      where s.id = student_id and s.owner_id = (select auth.uid())
    )
  );
