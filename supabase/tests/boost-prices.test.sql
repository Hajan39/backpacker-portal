-- Prices and discounts of promotion: who sets them, who gets them, how often.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(31);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 5) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 5) n
on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = pg_temp.id(5);
-- Members 1 to 4 have the jobs 11 to 14, the first one also 15.
insert into public.jobs (id, title, company, location, description, category, duration, salary, author_id)
select pg_temp.id(10 + n), 'Job ' || n, 'Farm', 'Nelson', 'Picking', 'agriculture', 'seasonal', 25,
  pg_temp.id(case n when 5 then 1 else n end) from generate_series(1, 5) n;

create function pg_temp.price(n integer, p_code text default null, p_item integer default null)
returns integer language sql as $$
  select q.amount from public.boost_quote(pg_temp.id(n), 'job', pg_temp.id(coalesce(p_item, 10 + n)), p_code, true) q;
$$;
create function pg_temp.buy(n integer, p_amount integer, p_code text default null, p_item integer default null)
returns text language sql as $$
  select payment from public.buy_boost(pg_temp.id(n), 'job', pg_temp.id(coalesce(p_item, 10 + n)), p_code, true, p_amount);
$$;
create function pg_temp.as_admin() returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(5), 'role', 'authenticated')::text, true);
$$;

set local role service_role;
select is(pg_temp.price(1), null, 'jobs are not on sale before somebody says so');
select throws_ok('select pg_temp.buy(1, 99000)', '23514', 'not_available', 'and cannot be bought');

-- The administrator
set local role authenticated;
select pg_temp.as_admin();
select lives_ok($$select public.admin_save_boost_price('job', 50000, 'CZK', 14, true, updated_at)
  from public.boost_prices where kind = 'job'$$, 'a price is changed and put on sale');
select throws_ok($$select public.admin_save_boost_price('job', 1, 'CZK', 14, true, '2026-01-01')$$,
  'P0002', null, 'what changed meanwhile is not overwritten');
select throws_ok($$select public.admin_save_boost_price('job', 50, 'CZK', 14, true, updated_at)
  from public.boost_prices where kind = 'job'$$, '23514', null, 'a price is not nothing by mistake');
select lives_ok($$select public.admin_add_boost_discount(50, null, null, 2, null)$$, 'half for the first two people');
select lives_ok($$select public.admin_add_boost_discount(100, ' start-2027 ', 'job', 1, current_date)$$, 'a code for one');
select lives_ok($$select public.admin_add_boost_discount(20, 'GOODS', 'listing', null, null)$$, 'a code for goods');
select throws_ok($$select public.admin_add_boost_discount(10, 'START-2027', null, null, null)$$,
  '23514', 'discount_taken', 'one code is there once');
select throws_ok($$select public.admin_add_boost_discount(10, 'X', null, null, null)$$, '23514', null, 'a code is not too short');
select throws_ok($$select public.admin_add_boost_discount(10, null, null, null, current_date - 1)$$,
  '23514', 'discount_until', 'not into the past');

-- The members
set local role service_role;
select is(pg_temp.price(1), 25000, 'half without asking');
select is(pg_temp.price(1, 'goods'), 25000, 'a code for goods does nothing for a job');
select throws_ok($$select pg_temp.buy(1, 25000, 'goods')$$, '23514', 'bad_code', 'and is refused');
select throws_ok('select pg_temp.buy(1, 100)', '23514', 'price_changed', 'nobody chooses the price');
select is(pg_temp.buy(1, 25000), 'pending', 'an order for half');
select is(pg_temp.buy(1, 25000), 'pending', 'the same thing again is the same order');
select is(pg_temp.price(1, null, 15), 50000, 'one member gets the discount once');
select is(pg_temp.buy(2, 25000), 'pending', 'the second person');
select is(pg_temp.price(3), 50000, 'the third one pays all of it');
select is(pg_temp.price(3, 'Start-2027'), 0, 'or nothing with a code');
select is(pg_temp.buy(3, 0, 'Start-2027'), 'paid', 'what is free is settled at once');
select results_eq('select job_id, ends_on from public.job_promotions',
  'select pg_temp.id(13), current_date + 14', 'and runs');
select throws_ok($$select pg_temp.buy(4, 0, 'START-2027')$$, '23514', 'bad_code', 'the code was for one person');
reset role;
update public.boost_orders set created_at = now() - interval '2 hours' where owner_id = pg_temp.id(2);
set local role service_role;
select is(pg_temp.price(4), 25000, 'a place nobody paid for is free again');

-- Nobody else
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(1), 'role', 'authenticated')::text, true);
select throws_ok('select code from public.boost_discounts', '42501', null, 'members do not read the codes');
select throws_ok($$select public.admin_add_boost_discount(100, null, null, null, null)$$, '42501', null, 'nor add any');

select pg_temp.as_admin();
select public.admin_end_boost_discount(id) from public.admin_boost_discounts() where code is null;
set local role service_role;
select is(pg_temp.price(4), 50000, 'an ended discount is over');

-- The server counts how many codes a member tries.
reset role;
set local role service_role;
select lives_ok(
  $$select public.count_write('00000000-0000-4000-8000-0000000000fe', 'boost_code', 2, 40)
    from generate_series(1, 2)$$,
  'the server may count the codes a member tries');
select throws_ok(
  $$select public.count_write('00000000-0000-4000-8000-0000000000fe', 'boost_code', 2, 40)$$,
  'PT429', 'too_many_writes', 'and is told when there were too many');
reset role;
select ok(
  not has_function_privilege('authenticated',
    'public.count_write(text, text, integer, integer)', 'execute'),
  'a member cannot use up the tries of somebody else');

select * from finish();
rollback;
