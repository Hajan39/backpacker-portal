-- Six tables nothing reads or writes any more, left from the first
-- version of the site. The owner agreed on 26 December 2026 to delete them with
-- what production held then: nothing in data_requests, groups and group_members,
-- five rows of the old cookie bar in cookie_policies and one in gdpr_config.
-- gdpr_consents stays, it may prove what members agreed to.
--
-- With anything else inside, this stops and deletes nothing.
--
-- Back: the tables are in supabase/schema.sql, their rows are gone for good.

lock table public.data_requests, public.groups, public.group_members,
  public.cookie_policies, public.gdpr_config, public.privacy_policy_versions
  in access exclusive mode;

do $$
begin
  if exists (select 1 from public.data_requests)
     or exists (select 1 from public.groups)
     or exists (select 1 from public.group_members)
     or (select count(*) from public.cookie_policies) > 5
     or (select count(*) from public.gdpr_config) > 1
     or exists (select 1 from public.cookie_policies where created_at >= '2025-11-01')
     or exists (select 1 from public.gdpr_config where created_at >= '2025-11-01')
  then
    raise exception 'There is more in the tables than the owner agreed to delete';
  end if;

  -- Its count was not seen. An old version may belong to a consent.
  if exists (select 1 from public.privacy_policy_versions) then
    raise warning 'privacy_policy_versions is not empty and stays';
  else
    drop table public.privacy_policy_versions;
  end if;
end;
$$;

-- No cascade: what still needs one of them stops the migration.
drop policy "Owners and admins can manage members" on public.group_members;
drop policy "Members can view their groups" on public.groups;
drop policy "Owners and admins can update groups" on public.groups;
drop table public.group_members;
drop table public.groups;
drop table public.data_requests;
drop table public.cookie_policies;
drop table public.gdpr_config;

drop function private.can_manage_group_members(uuid);
drop function private.is_group_admin(uuid);
drop function private.is_group_member(uuid);
drop function private.is_group_public(uuid);
