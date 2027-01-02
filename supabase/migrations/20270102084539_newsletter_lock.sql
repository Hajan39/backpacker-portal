-- The limit of 40 confirmations a day holds also when many people ask at once.
-- Until now two requests could both count 39 and both send a letter. The rest of
-- the function stays as it was.
create or replace function public.claim_newsletter_confirmation(p_email text)
 returns uuid
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_token uuid;
begin
  -- One after the other. It has to be a statement of its own: only the next one
  -- sees what the request before it wrote.
  perform pg_advisory_xact_lock(hashtextextended('newsletter_confirmations', 0));
  update public.newsletter_subscribers
  set confirm_sent_at = now()
  where lower(email) = lower(btrim(p_email))
    and confirmed_at is null and unsubscribed_at is null
    and (confirm_sent_at is null or confirm_sent_at < now() - interval '1 day')
    -- However many addresses somebody invents, so many letters leave a day.
    and (select count(*) from public.newsletter_subscribers s
         where s.confirm_sent_at > now() - interval '1 day') < 40
  returning unsubscribe_token into v_token;
  return v_token;
end;
$function$;
