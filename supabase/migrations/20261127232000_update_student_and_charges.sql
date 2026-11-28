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

  if p_email is null
    or char_length(btrim(p_email)) not between 3 and 254
    or btrim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid student email' using errcode = '22023';
  end if;

  if p_monthly_amount_cents is null or p_monthly_amount_cents <= 0 then
    raise exception 'Invalid monthly amount' using errcode = '22023';
  end if;

  if p_due_day is null or p_due_day not between 1 and 31 then
    raise exception 'Invalid due day' using errcode = '22023';
  end if;

  select profile.early_discount_percent
  into current_discount_percent
  from public.profiles as profile
  where profile.id = current_owner_id;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  update public.students as student
  set full_name = btrim(p_full_name),
      email = lower(btrim(p_email)),
      monthly_amount_cents = p_monthly_amount_cents,
      due_day = p_due_day,
      updated_at = now()
  where student.id = p_student_id
    and student.owner_id = current_owner_id
  returning jsonb_build_object(
    'id', student.id,
    'full_name', student.full_name,
    'email', student.email,
    'monthly_amount_cents', student.monthly_amount_cents,
    'due_day', student.due_day
  ) into updated_student;

  if not found then
    raise exception 'Student not found' using errcode = 'P0002';
  end if;

  with recalculated as (
    select charge.id,
      (
        date_trunc('month', charge.reference_month)::date
        + least(
          p_due_day,
          extract(day from (date_trunc('month', charge.reference_month) + interval '1 month - 1 day'))::integer
        ) - 1
      )::date as next_due_date,
      charge.paid_at
    from public.monthly_charges as charge
    where charge.student_id = p_student_id
      and charge.owner_id = current_owner_id
  ), with_discounts as (
    select recalculated.id,
      recalculated.next_due_date,
      case
        when (recalculated.paid_at is not null
          and (recalculated.paid_at at time zone 'America/Sao_Paulo')::date < recalculated.next_due_date)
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

revoke all on function public.update_student_and_charges(uuid, text, text, integer, integer) from public, anon;
grant execute on function public.update_student_and_charges(uuid, text, text, integer, integer) to authenticated;
