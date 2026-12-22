-- Members' email address, date of birth and last sign-in time must only be
-- readable by the member themselves.
--
-- Before this migration:
--   * the policy "Users can view public profiles" let every signed-in user
--     read whole rows of every member visible in the community, and
--   * search_users / get_public_profiles returned whole rows with definer
--     rights.
--
-- Now:
--   * the API roles can no longer select those three columns from the table;
--   * the directory functions return rows with contact data blanked;
--   * a member reads their own full row through get_my_profile();
--   * an employer reads the email of people who applied to their own job
--     through get_applicant_contacts().

-- A copy of a user row that is safe to show to other people.
create or replace function public.public_user_row(u public.users)
returns public.users
language sql
stable
set search_path = public
as $$
  select jsonb_populate_record(
    null::public.users,
    case
      when u.is_visible_in_community is true then
        (to_jsonb(u) - 'date_of_birth' - 'last_login')
          || jsonb_build_object(
               'email', '',
               'name', case when u.name like '%@%'
                            then split_part(u.name, '@', 1) else u.name end
             )
      else
        -- Hidden from the community: a name and a picture, nothing else.
        jsonb_build_object(
          'id', u.id,
          'email', '',
          'name', case when coalesce(u.display_name, u.name) like '%@%'
                       then split_part(coalesce(u.display_name, u.name), '@', 1)
                       else coalesce(u.display_name, u.name) end,
          'display_name', u.display_name,
          'profile_picture', u.profile_picture,
          'role', u.role,
          'is_visible_in_community', false,
          'created_at', u.created_at
        )
    end
  );
$$;

drop function if exists public.get_public_profiles(integer);
create function public.get_public_profiles(result_limit integer default 24)
returns setof public.users
language sql
stable
security definer
set search_path = public
as $$
  select (public.public_user_row(u)).*
  from (
    select * from public.users
    where is_visible_in_community is true and deleted_at is null
    order by created_at desc nulls last
    limit least(greatest(coalesce(result_limit, 24), 1), 500)
  ) u;
$$;

drop function if exists public.search_users(text, integer);
create function public.search_users(
  search_term text,
  result_limit integer default 20
)
returns setof public.users
language sql
stable
security definer
set search_path = public
as $$
  select (public.public_user_row(u)).*
  from (
    select * from public.users
    where is_visible_in_community is true
      and deleted_at is null
      and length(btrim(coalesce(search_term, ''))) >= 2
      and (
        -- Never matches on email, so the search cannot be used to test
        -- whether an address is registered.
        coalesce(display_name, '') ilike '%' || btrim(search_term) || '%'
        or (name not like '%@%' and name ilike '%' || btrim(search_term) || '%')
        or coalesce(first_name, '') ilike '%' || btrim(search_term) || '%'
        or coalesce(last_name, '') ilike '%' || btrim(search_term) || '%'
        or coalesce(location, '') ilike '%' || btrim(search_term) || '%'
        or coalesce(nationality, '') ilike '%' || btrim(search_term) || '%'
      )
    order by created_at desc nulls last
    limit least(greatest(coalesce(result_limit, 20), 1), 100)
  ) u;
$$;

create or replace function public.get_user_profile(p_user_id uuid)
returns setof public.users
language sql
stable
security definer
set search_path = public
as $$
  select (public.public_user_row(u)).*
  from public.users u
  where u.id = p_user_id and u.deleted_at is null;
$$;

create or replace function public.get_my_profile()
returns setof public.users
language sql
stable
security definer
set search_path = public
as $$
  select * from public.users where id = auth.uid();
$$;

create or replace function public.get_applicant_contacts(p_job_id uuid)
returns table (applicant_id uuid, email text)
language sql
stable
security definer
set search_path = public
as $$
  select a.applicant_id, u.email
  from public.applications a
  join public.jobs j on j.id = a.job_id
  join public.users u on u.id = a.applicant_id
  where a.job_id = p_job_id and j.author_id = auth.uid();
$$;

revoke all on function public.public_user_row(public.users) from public, anon, authenticated;
revoke all on function public.get_public_profiles(integer) from public, anon;
revoke all on function public.search_users(text, integer) from public, anon;
revoke all on function public.get_my_profile() from public, anon;
revoke all on function public.get_applicant_contacts(uuid) from public, anon;
revoke all on function public.get_user_profile(uuid) from public;
grant execute on function public.get_public_profiles(integer) to authenticated, service_role;
grant execute on function public.search_users(text, integer) to authenticated, service_role;
grant execute on function public.get_my_profile() to authenticated, service_role;
grant execute on function public.get_applicant_contacts(uuid) to authenticated, service_role;
-- Sellers and authors are shown by name to visitors too.
grant execute on function public.get_user_profile(uuid) to anon, authenticated, service_role;

-- Column privileges: everything except the contact columns.
do $$
declare
  cols text;
begin
  select string_agg(quote_ident(a.attname), ', ' order by a.attnum) into cols
  from pg_attribute a
  where a.attrelid = 'public.users'::regclass
    and a.attnum > 0
    and not a.attisdropped
    and a.attname not in ('email', 'date_of_birth', 'last_login');

  revoke select on table public.users from anon, authenticated;
  execute format('grant select (%s) on table public.users to anon, authenticated', cols);
end;
$$;
