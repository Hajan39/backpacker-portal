-- Adverts of partners: who reads them, when, and who writes them.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(27);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'member@example.test', now()),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'member@example.test', 'Member'),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', 'Admin')
  on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = '00000000-0000-4000-8000-000000000003';
create temp table made (name text primary key, id uuid);
grant all on made to authenticated, anon;

create function pg_temp.save(p_name text, p_from date, p_to date, p_url text default 'https://partner.example/a?ref=1',
  p_kind text default 'paid', p_text text default 'Text', p_place text default 'guides', p_category text default 'work') returns uuid language sql as $$
  select public.admin_save_ad(p_name, p_kind, p_place, p_category, 'AU', p_url,
    jsonb_build_object('en', jsonb_build_object('title', 'Title', 'text', p_text, 'button', 'Go')),
    p_from, p_to);
$$;
create function pg_temp.act(p_name text, p_action text) returns void language sql as $$
  select public.admin_set_ad(a.id, a.updated_at, p_action)
  from public.admin_ads() a where a.advertiser = p_name;
$$;

-- The administrator -------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
insert into made select 'now', pg_temp.save('now', current_date, current_date);
insert into made select 'open', pg_temp.save('open', current_date - 5, null);
insert into made select 'over', pg_temp.save('over', current_date - 5, current_date - 1);
insert into made select 'soon', pg_temp.save('soon', current_date + 1, null);
insert into made select 'draft', pg_temp.save('draft', current_date, null);
select is((select count(*) from public.admin_ads()), 5::bigint, 'an administrator sees all of them');
select is_empty('select 1 from public.ads', 'a new one is not on the site');
select lives_ok(format('select pg_temp.act(%L, %L)', name, 'published'), name || ' is published')
from made where name <> 'draft' order by name;
select throws_ok($$select pg_temp.act('now', 'published')$$, 'P0002', null, 'publishing twice is noticed');
select throws_ok($$select pg_temp.act('now', 'gone')$$, '22023', null, 'an unknown action is refused');
select throws_ok($$select public.admin_set_ad(id, '2026-01-01', 'hidden') from made where name = 'now'$$,
  'P0002', null, 'what changed meanwhile is not touched');
select throws_ok(sql, '23514', null, why)
from (values
  ($$select pg_temp.save('x', current_date, null, 'http://partner.example')$$, 'an address without https is refused'),
  ($$select pg_temp.save('x', current_date, null, 'https://me:pass@partner.example')$$, 'a password in the address is refused'),
  ($$select pg_temp.save('x', current_date, null, 'javascript:alert(1)')$$, 'a script is refused'),
  ($$select pg_temp.save('x', current_date, current_date - 1)$$, 'an end before the start is refused'),
  ($$select pg_temp.save('x', current_date, null, p_kind => 'secret')$$, 'an advert says what it is'),
  ($$select pg_temp.save(' ', current_date, null)$$, 'an advert says whose it is'),
  ($$select pg_temp.save('x', current_date, null, p_place => 'everywhere')$$, 'a category belongs to one place'),
  ($$select pg_temp.save('x', current_date, null, p_category => 'A b')$$, 'a category is a plain name'),
  ($$select pg_temp.save('x', current_date, null, p_text => repeat('a', 301))$$, 'a long text is refused')) t (sql, why);
select throws_ok($$insert into public.ads (advertiser, kind, place, url, texts)
  values ('x', 'paid', 'jobs', 'https://a.example', '{}')$$, '42501', null,
  'an administrator does not go around the functions');

-- A member ------------------------------------------------------------------------
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select results_eq('select advertiser from public.ads order by 1', $$values ('now'), ('open')$$,
  'a member sees what runs today, not what is over, coming or a draft');
select throws_ok('select * from public.admin_ads()', '42501', null, 'but not the list of the administration');
select throws_ok($$select pg_temp.save('mine', current_date, null)$$, '42501', null, 'a member adds nothing');
select throws_ok($$select public.admin_set_ad(id, now(), 'deleted') from made where name = 'now'$$,
  '42501', null, 'a member deletes nothing');

-- A guest -------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select results_eq('select advertiser from public.ads order by 1', $$values ('now'), ('open')$$,
  'a guest sees the same');
select throws_ok('delete from public.ads', '42501', null, 'a guest deletes nothing');

-- Off the site again ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select pg_temp.act('now', 'hidden');
select pg_temp.act('open', 'deleted');
select pg_temp.act('draft', 'deleted');
select is_empty('select 1 from public.ads', 'hidden and deleted ones are gone from the site');
select results_eq($$select title from public.admin_history() where action = 'ad_deleted' order by id$$,
  $$values ('open'), (null)$$, 'the log names only what was public');

select * from finish();
rollback;
