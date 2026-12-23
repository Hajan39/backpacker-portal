-- A rating needs a finished deal between the two members. Until now anybody
-- could rate anybody, as often as they invented a new context.
create or replace function public.guard_reviews_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.reviewer_id is distinct from auth.uid() then
      raise exception 'A review can only be written by the signed-in user'
        using errcode = '42501';
    end if;
    if new.reviewed_id = new.reviewer_id then
      raise exception 'You cannot review yourself' using errcode = '42501';
    end if;
    if not (
      (new.context_type = 'LISTING' and exists (
        select 1 from public.listing_transfers t
        where t.listing_id = new.context_id and t.status::text = 'completed'
          and ((t.buyer_id = new.reviewer_id and t.seller_id = new.reviewed_id)
               or (t.seller_id = new.reviewer_id and t.buyer_id = new.reviewed_id))
      ))
      or (new.context_type = 'JOB' and exists (
        select 1 from public.applications a
        join public.jobs j on j.id = a.job_id
        where a.job_id = new.context_id and a.status = 'ACCEPTED'
          and ((a.applicant_id = new.reviewer_id and j.author_id = new.reviewed_id)
               or (j.author_id = new.reviewer_id and a.applicant_id = new.reviewed_id))
      ))
    ) then
      raise exception 'You can only review somebody you made a deal with'
        using errcode = '42501';
    end if;
    if char_length(coalesce(new.comment, '')) > 1000 then
      raise exception 'The comment is too long' using errcode = '23514';
    end if;
    return new;
  end if;

  if new.reviewer_id is distinct from old.reviewer_id
     or new.reviewed_id is distinct from old.reviewed_id
     or new.context_id is distinct from old.context_id
     or new.context_type is distinct from old.context_type then
    raise exception 'A review cannot be reassigned' using errcode = '42501';
  end if;

  return new;
end;
$$;
revoke all on function public.guard_reviews_write() from public, anon, authenticated;
