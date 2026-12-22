-- Fix for 20261223000001: conversations.participant_ids is text[] in the live
-- database, not uuid[]. Comparing it with auth.uid() directly raised
-- "operator does not exist: uuid = text", which blocked starting a
-- conversation and sending a message. The comparison now casts both sides to
-- text, which is correct for either column type.

create or replace function public.guard_conversations_write()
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
    if not (auth.uid()::text = any (new.participant_ids::text[])) then
      raise exception 'You can only start a conversation you take part in'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.participant_ids is distinct from old.participant_ids then
    raise exception 'The participants of a conversation cannot be changed'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.guard_messages_write()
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
    if new.sender_id is distinct from auth.uid() then
      raise exception 'A message can only be sent as the signed-in user'
        using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.conversations c
      where c.id = new.conversation_id
        and auth.uid()::text = any (c.participant_ids::text[])
    ) then
      raise exception 'You are not part of this conversation'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.conversation_id is distinct from old.conversation_id
     or new.sender_id is distinct from old.sender_id then
    raise exception 'A message cannot be moved or reassigned'
      using errcode = '42501';
  end if;

  -- Other participants may mark a message as read, nothing more.
  if auth.uid() is distinct from old.sender_id
     and (new.text is distinct from old.text
          or to_jsonb(new.attachments) is distinct from to_jsonb(old.attachments)
          or new.created_at is distinct from old.created_at) then
    raise exception 'Only the sender can edit a message'
      using errcode = '42501';
  end if;

  return new;
end;
$$;
