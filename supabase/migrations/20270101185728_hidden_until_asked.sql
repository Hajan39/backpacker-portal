-- A new profile is hidden until its owner decides. Empty means that nobody asked yet:
-- every function that shows profiles asks for "is true", so it counts as hidden. The
-- home page asks. Members who have a profile already keep what they have.
alter table public.users alter column is_visible_in_community drop default;
comment on column public.users.is_visible_in_community is
  'Empty until the member answers, which counts as hidden.';
