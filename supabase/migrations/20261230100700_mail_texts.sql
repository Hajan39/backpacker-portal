-- Texts of the e-mails the site sends, changed in the administration. The usual
-- ones stay in the code; a row here takes the place of one of them in one language.
-- Trying an e-mail out is counted here too, so that nobody sends mail in bulk.
--
-- Only adds things, so the previous version of the app does not notice, and the
-- new one sends the usual texts when the table is not there.
-- Back: drop the three functions admin_*mail* and the table public.mail_texts. The
-- changed texts are lost with it and the usual ones are sent again.

create table public.mail_texts (
  language text not null check (language in ('en', 'cs', 'de', 'es', 'fr', 'it', 'ja',
    'ko', 'nl', 'pl', 'pt', 'ru', 'th', 'tr', 'vi', 'zh')),
  name text not null check (name ~ '^[a-z_]{1,60}$'),
  text text not null check (char_length(text) <= 600 and text ~ '\S' and text !~ '[[:cntrl:]]'),
  updated_at timestamptz not null default now(),
  primary key (language, name),
  -- Whoever is blocked or loses a post has a right to know why.
  constraint mail_texts_reason check (
    name not in ('content_hidden', 'photos_removed', 'account_blocked',
      'content_returned', 'profile_cleaned')
    or strpos(text, '{{reason}}') > 0)
);
comment on table public.mail_texts is
  'Texts of e-mails changed in the administration, in place of those in the code';

alter table public.mail_texts enable row level security;
revoke all on public.mail_texts from public, anon, authenticated, service_role;
grant select on public.mail_texts to service_role;

create trigger refuse_blocked_account before insert or update or delete
  on public.mail_texts for each statement
  execute function private.refuse_blocked_account();

create function public.admin_mail_texts()
returns table (language text, name text, text text)
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query select m.language, m.name, m.text from public.mail_texts m;
end;
$$;

-- p_texts: {"name": "new text"}, null for the usual one. p_seen: what the
-- administrator had in front of them, null where it was the usual text.
create function public.admin_save_mail_texts(p_language text, p_texts jsonb, p_seen jsonb)
returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  item record;
  before text;
begin
  if jsonb_typeof(p_texts) is distinct from 'object'
     or (select count(*) from jsonb_each(p_texts)) not between 1 and 10
     or exists (select 1 from jsonb_each(p_texts) t
                where jsonb_typeof(t.value) not in ('string', 'null')) then
    raise exception 'mail_texts' using errcode = '23514';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mail_texts', 0));
  for item in select t.key, t.value from jsonb_each_text(p_texts) t loop
    select m.text into before from public.mail_texts m
    where m.language = p_language and m.name = item.key;
    if before is distinct from (p_seen ->> item.key) then
      raise exception 'Changed meanwhile' using errcode = 'P0002';
    end if;
    if item.value is null then
      delete from public.mail_texts m where m.language = p_language and m.name = item.key;
    else
      insert into public.mail_texts as m (language, name, text)
      values (p_language, item.key, btrim(item.value))
      on conflict on constraint mail_texts_pkey
      do update set text = excluded.text, updated_at = clock_timestamp();
    end if;
  end loop;
  perform private.log_admin(me, 'mail_saved', 'mail', p_language, null,
    p_language || ': ' || (select string_agg(k, ', ' order by k) from jsonb_object_keys(p_texts) k),
    (select string_agg(t.value, e'\n' order by t.key) from jsonb_each_text(p_texts) t));
end;
$$;

-- Asked before a trial e-mail goes out. The address is not kept.
create function public.admin_claim_test_mail(p_mail text, p_language text) returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
begin
  perform pg_advisory_xact_lock(hashtextextended('mail_test', 0));
  if (select count(*) from public.admin_log l
      where l.action = 'mail_test' and l.created_at > now() - interval '1 day') >= 30 then
    raise exception 'mail_limit' using errcode = '23514';
  end if;
  perform private.log_admin(me, 'mail_test', 'mail', left(p_mail, 60), null,
    left(p_language, 5) || ': ' || left(p_mail, 60));
end;
$$;

revoke all on function public.admin_mail_texts() from public, anon;
revoke all on function public.admin_save_mail_texts(text, jsonb, jsonb) from public, anon;
revoke all on function public.admin_claim_test_mail(text, text) from public, anon;
grant execute on function public.admin_mail_texts() to authenticated;
grant execute on function public.admin_save_mail_texts(text, jsonb, jsonb) to authenticated;
grant execute on function public.admin_claim_test_mail(text, text) to authenticated;
