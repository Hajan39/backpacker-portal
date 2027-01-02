-- A new profile is found by nobody until its owner shows it.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(4);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'new@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'new@example.test', 'New') on conflict (id) do nothing;
select is((select is_visible_in_community from public.users), null, 'nobody asked a new member yet');

set local role anon;
select is_empty($$select 1 from public.get_user_profile('00000000-0000-4000-8000-000000000001')$$,
  'a guest cannot open the profile');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is_empty($$select 1 from public.get_public_profiles()$$, 'nor does a member find it in the list');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
update public.users set is_visible_in_community = true where id = '00000000-0000-4000-8000-000000000001';
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select isnt_empty($$select 1 from public.get_user_profile('00000000-0000-4000-8000-000000000001')$$,
  'after the owner shows it, a guest can');
select * from finish();
rollback;
