alter table public.students add column email text;
alter table public.students alter column phone drop not null;
alter table public.students
  add constraint students_email_valid check (
    email is null or (
      email = lower(btrim(email))
      and char_length(btrim(email)) between 3 and 254
    )
  );

alter table public.whatsapp_reminder_logs rename to email_reminder_logs;
alter table public.email_reminder_logs
  rename constraint whatsapp_reminder_charge_owner_fk to email_reminder_charge_owner_fk;
alter table public.email_reminder_logs
  rename constraint whatsapp_reminder_once_per_charge_day to email_reminder_once_per_charge_day;
alter index public.whatsapp_reminder_logs_pkey rename to email_reminder_logs_pkey;
alter index public.whatsapp_reminder_logs_owner_day_idx rename to email_reminder_logs_owner_day_idx;
alter index public.whatsapp_reminder_logs_charge_owner_idx rename to email_reminder_logs_charge_owner_idx;
