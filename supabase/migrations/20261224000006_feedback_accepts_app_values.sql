-- The feedback form sends lower-case values ("feature", "ui-ux", "medium")
-- and the old checks rejected them, so no feedback could ever be saved.
-- Accept exactly the values the application uses, in either case.
do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    where con.conrelid = 'public.feedback'::regclass
      and con.contype = 'c'
      and exists (
        select 1 from pg_attribute a
        where a.attrelid = con.conrelid
          and a.attnum = any (con.conkey)
          and a.attname in ('type', 'category', 'priority', 'status')
      )
  loop
    execute format('alter table public.feedback drop constraint %I', c.conname);
  end loop;
end;
$$;

alter table public.feedback
  add constraint feedback_type_check check (
    lower(type) in ('bug', 'feature', 'improvement', 'question', 'other')
  ) not valid,
  add constraint feedback_category_check check (
    lower(category) in (
      'ui-ux', 'performance', 'functionality', 'mobile', 'accessibility',
      'internationalization', 'security', 'documentation', 'other'
    )
  ) not valid,
  add constraint feedback_priority_check check (
    lower(priority) in ('low', 'medium', 'high', 'critical')
  ) not valid,
  add constraint feedback_status_check check (
    lower(status) in (
      'open', 'submitted', 'under-review', 'under_review', 'planned',
      'in-progress', 'in_progress', 'testing', 'completed', 'rejected',
      'duplicate', 'resolved', 'closed'
    )
  ) not valid;
