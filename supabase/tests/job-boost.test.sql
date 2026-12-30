-- Jobs highlighted through Stripe: who may order, what a payment starts and ends.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(21);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 3) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 3) n
on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = pg_temp.id(3);
insert into public.jobs (id, title, company, location, description, category, duration, salary, author_id, source, valid_until)
select pg_temp.id(n), 'Job ' || n, 'Farm', 'Nelson', 'Picking', 'agriculture', 'seasonal', 25,
  pg_temp.id(1), source, until
from (values (11, null, null::date), (12, 'other.example', null), (13, null, current_date - 1),
  (14, null, null)) t (n, source, until);

create function pg_temp.buy(p_job integer, p_owner integer default 1, p_live boolean default true)
returns uuid language sql as $$
  select (public.open_job_boost_order(pg_temp.id(p_owner), pg_temp.id(p_job), 30, 99000, 'CZK', p_live)).id;
$$;
create function pg_temp.say(p_order uuid, p_payment text, p_amount integer default 99000, p_live boolean default true)
returns text language sql as $$
  select public.settle_boost_order(p_order, p_payment, 'cs_' || p_order, 'pi_' || p_order, p_amount, 'czk', p_live);
$$;
create temp table made (name text primary key, id uuid);
grant all on made to service_role;

set local role service_role;
select throws_ok('select pg_temp.buy(11, 2)', '42501', 'not_yours', 'a job of somebody else');
select throws_ok('select pg_temp.buy(12)', '23514', 'not_for_sale', 'an imported job');
select throws_ok('select pg_temp.buy(13)', '23514', 'not_for_sale', 'a job that is over');
insert into made select 'first', pg_temp.buy(11);
select is(pg_temp.buy(11), (select id from made), 'two clicks make one order');
select is(pg_temp.say((select id from made), 'pending'), 'pending', 'an open payment');
select is_empty('select 1 from public.job_promotions', 'starts nothing');
select is(pg_temp.say((select id from made), 'paid'), 'paid', 'a payment');
select results_eq('select job_id, starts_on, ends_on from public.job_promotions',
  $$values (pg_temp.id(11), current_date, current_date + 30)$$, 'starts thirty days');
select pg_temp.say((select id from made), 'paid');
select is((select count(job_id) from public.job_promotions), 1::bigint, 'and only once');
select throws_ok('select pg_temp.buy(11)', '23514', 'already_promoted', 'nobody pays twice');

insert into made select 'wrong', pg_temp.buy(14);
select pg_temp.say((select id from made where name = 'wrong'), 'paid', 1);
select is((select problem from public.boost_orders where id = (select id from made where name = 'wrong')),
  'amount', 'another amount starts nothing');
insert into made select 'trial', pg_temp.buy(14, 1, false);
select pg_temp.say((select id from made where name = 'trial'), 'paid', 99000, false);
insert into made select 'late', pg_temp.buy(14);
reset role;
update public.jobs set listed = false where id = pg_temp.id(14);
set local role service_role;
select pg_temp.say((select id from made where name = 'late'), 'paid');
select is((select problem from public.boost_orders where id = (select id from made where name = 'late')),
  'not_for_sale', 'a job taken down meanwhile starts nothing');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select results_eq('select job_id from public.job_promotions', 'select pg_temp.id(11)',
  'visitors see the paid one, not the trial');
select throws_ok('select order_id from public.job_promotions', '42501', null, 'and not the order');
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(1), 'role', 'authenticated')::text, true);
select is((select count(job_id) from public.job_promotions), 2::bigint, 'the author sees the trial too');
select is((select count(*) from public.boost_orders), 4::bigint, 'and their orders');
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(2), 'role', 'authenticated')::text, true);
select is((select count(*) from public.boost_orders), 0::bigint, 'somebody else sees none');

-- What an administrator sets stands beside what was paid.
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(3), 'role', 'authenticated')::text, true);
select public.admin_promote_job(pg_temp.id(11), current_date + 5);
select public.admin_promote_job(pg_temp.id(11), current_date + 6);
select results_eq('select ends_on from public.admin_job_promotions()', 'select current_date + 6',
  'the list has only what was set by hand');
select public.admin_promote_job(pg_temp.id(11), null);
select is((select count(job_id) from public.job_promotions), 1::bigint, 'ending it leaves the paid one');

set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select pg_temp.say((select id from made where name = 'first'), 'refunded');
select is((select count(job_id) from public.job_promotions where live), 0::bigint, 'a refund ends it');
select pg_temp.say((select id from made where name = 'first'), 'paid');
select is((select payment from public.boost_orders where id = (select id from made where name = 'first')),
  'refunded', 'and a late message does not start it again');

select * from finish();
rollback;
