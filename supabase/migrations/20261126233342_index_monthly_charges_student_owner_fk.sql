create index monthly_charges_student_owner_fk_idx
  on public.monthly_charges (student_id, owner_id);
