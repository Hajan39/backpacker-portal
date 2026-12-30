-- Rewards for inviting: only for a friend who takes part for a week.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(12);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at, created_at)
select pg_temp.id(n), 'm' || n || '@example.test', now(), now() from generate_series(1, 6) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 6) n
on conflict (id) do nothing;

-- Posted by the member, then made older by the server.
create function pg_temp.advert(n integer, p_photos text[], p_age interval) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(n))::text, true);
  insert into public.listings (owner_id, title, description, category, condition, status, photos)
  values (pg_temp.id(n), 'Tent of ' || n, 'Used once.', 'camping_gear', 'good', 'for_sale', p_photos);
  perform set_config('request.jwt.claims', '', true);
  update public.listings set created_at = now() - p_age where owner_id = pg_temp.id(n);
end;
$$;
create function pg_temp.given(n integer) returns text language sql as $$
  select coalesce(string_agg(reason || ' ' || days, ', ' order by days, id), '')
  from public.promotion_credits where member_id = pg_temp.id(n);
$$;

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(2), 'role', 'authenticated')::text, true);
select ok(public.accept_invite(pg_temp.id(1)), 'an invitation counts');
select ok(not public.accept_invite(pg_temp.id(3)), 'only the first one');
reset role;
select is(pg_temp.given(2), '', 'signing up alone brings nothing');

insert into public.referrals (referrer_id, referred_user_id)
select pg_temp.id(1), pg_temp.id(n) from generate_series(3, 6) n;

select pg_temp.advert(2, null, interval '9 days');
select is(public.settle_invites(), 0, 'an advert without a photo is not enough');
update public.listings set photos = '{a.jpg}', created_at = now() - interval '6 days';
select is(public.settle_invites(), 0, 'neither is one younger than a week');
update public.listings set created_at = now() - interval '8 days';
select is(public.settle_invites(), 1, 'an advert with a photo is, after a week');
select is(pg_temp.given(2) || ' / ' || pg_temp.given(1), 'invited 3 / friend 7', 'both get their days');
select is(public.settle_invites(), 0, 'and only once');

select pg_temp.advert(n, '{a.jpg}', interval '8 days') from generate_series(3, 6) n;
select is(public.settle_invites(), 2, 'three friends in 30 days count');
select is(pg_temp.given(1), 'friend 7, friend 7, friend 7, three 14', 'with the reward for three');
select is(pg_temp.given(5) || pg_temp.given(6), 'invited 3invited 3', 'the friends do not wait for the inviter');
update public.referrals set qualified_at = now() - interval '31 days' where qualified_at is not null;
select is(public.settle_invites(), 2, 'the others count later');

select * from finish();
rollback;
