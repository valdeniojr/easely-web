begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'company-a@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'company-b@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.companies (id, owner_id, name)
values ('33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'Empresa A 2');

insert into public.students (id, owner_id, company_id, full_name, phone, monthly_amount_cents, due_day)
values
  ('44444444-4444-4444-8444-444444444444', '11111111-1111-4111-8111-111111111111', (select id from public.companies where owner_id = '11111111-1111-4111-8111-111111111111' order by created_at limit 1), 'Aluno Empresa A', '+5511999999999', 10000, 5),
  ('55555555-5555-4555-8555-555555555555', '22222222-2222-4222-8222-222222222222', (select id from public.companies where owner_id = '22222222-2222-4222-8222-222222222222' order by created_at limit 1), 'Aluno Empresa B', '+5511888888888', 12000, 10);

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select is((select count(*)::integer from public.students), 1, 'owner can read their student rows');
select is((select count(*)::integer from public.students where owner_id = '22222222-2222-4222-8222-222222222222'), 0, 'owner cannot read another owner student');
select is((select count(*)::integer from public.companies where owner_id = '22222222-2222-4222-8222-222222222222'), 0, 'owner cannot read another owner company');
reset role;

select throws_ok(
  $$insert into public.students (owner_id, company_id, full_name, phone, monthly_amount_cents, due_day)
    values ('11111111-1111-4111-8111-111111111111', (select id from public.companies where owner_id = '22222222-2222-4222-8222-222222222222' limit 1), 'Invalid cross owner', '+5511777777777', 9000, 5)$$,
  '23503', null, 'company owner foreign key rejects cross-owner student assignment'
);

select * from finish();
rollback;
