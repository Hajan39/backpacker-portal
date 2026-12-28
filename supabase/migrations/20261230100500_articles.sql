-- Stories and articles: no second copy of a text, nothing empty or made of links,
-- and hints for the administrator about what waits. Links of members lead to the
-- service they name. Changes and deletes no row that exists.
--
-- Back: drop the triggers story_worth_reading and keep_story_texts on travel_logs and
-- check_member_links on users, the functions and the two tables in the schema private
-- made here, and take private.export_more from 20261229000000_trip_budget_and_rides.sql.
-- The app works without them: it shows no similar stories and no signals.

create extension if not exists pg_trgm with schema extensions;

-- What stories say, in every language ----------------------------------------------

-- Lower case, without links, signs of headings and repeated spaces.
create function private.plain_text(p_text text) returns text
language sql immutable set search_path to ''
as $$
  select btrim(regexp_replace(regexp_replace(lower(coalesce(p_text, '')),
    '(https?://|www\.)\S+', ' ', 'g'), '[^[:alnum:]]+', ' ', 'g'));
$$;
revoke all on function private.plain_text(text) from public;

-- A sample of what a text says: the hundred smallest hashes of four words in a row, or
-- of eight letters where a language does not divide words. Trigrams of whole texts were
-- slow, and called unrelated texts on one subject half the same.
create function private.text_marks(p_plain text) returns bigint[]
language plpgsql immutable set search_path to ''
as $$
declare
  words text[] := string_to_array(p_plain, ' ');
  dense boolean := char_length(p_plain) > 12 * cardinality(words);
  separator text := case when dense then '' else ' ' end;
  last_start integer;
begin
  if dense then
    words := regexp_split_to_array(replace(p_plain, ' ', ''), '');
  end if;
  last_start := greatest(cardinality(words) - case when dense then 7 else 3 end, 1);
  return (
    select coalesce(array_agg(m.mark order by m.mark), '{}') from (
      select distinct hashtextextended(r.run, 0) as mark
      from (select w.at, case when dense
              then string_agg(w.word, separator) over (order by w.at rows between current row and 7 following)
              else string_agg(w.word, separator) over (order by w.at rows between current row and 3 following)
            end as run
            from unnest(words) with ordinality as w(word, at)) r
      where r.at <= last_start
      order by mark limit 100) m);
end;
$$;
revoke all on function private.text_marks(text) from public;

-- From 0 for nothing in common to 1 for the same: how much of both samples is shared.
create function private.likeness(p_one bigint[], p_other bigint[]) returns real
language sql immutable set search_path to ''
as $$
  select coalesce(avg((m.mark = any (p_one) and m.mark = any (p_other))::integer), 0)::real
  from (select distinct x.mark from unnest(p_one || p_other) x(mark) order by x.mark limit 100) m;
$$;
revoke all on function private.likeness(bigint[], bigint[]) from public;

create table private.story_texts (
  log_id uuid not null references public.travel_logs(id) on delete cascade,
  -- 'main' or the language of a translation.
  version text not null,
  title text not null,
  subject text not null,
  letters integer not null,
  marks bigint[] not null,
  primary key (log_id, version)
);
comment on table private.story_texts is
  'Titles and samples of travel_logs for comparing. Made by a trigger, never shown';
alter table private.story_texts enable row level security;
revoke all on private.story_texts from public, anon, authenticated;
create index story_texts_subject on private.story_texts
  using gin (subject extensions.gin_trgm_ops);
create index story_texts_marks on private.story_texts using gin (marks);

create function private.versions_of(p_title text, p_content text, p_translations jsonb)
returns table (version text, title text, content text)
language sql immutable set search_path to ''
as $$
  select 'main', coalesce(p_title, ''), coalesce(p_content, '')
  union all
  -- Anything else than an object is refused by the check of the column.
  select v.key, v.value ->> 'title', v.value ->> 'content'
  from jsonb_each(case when jsonb_typeof(p_translations) = 'object' then p_translations end) v;
$$;
revoke all on function private.versions_of(text, text, jsonb) from public;

-- How a text was written, told by the browser: a hint, not a proof.
create table private.story_writing (
  log_id uuid primary key references public.travel_logs(id) on delete cascade,
  seconds integer check (seconds between 0 and 1000000),
  pasted integer not null check (pasted between 0 and 100000)
);
comment on table private.story_writing is
  'Seconds spent writing, null when not all of it was seen, and letters pasted at once. Goes when the story is published';
alter table private.story_writing enable row level security;
revoke all on private.story_writing from public, anon, authenticated;

create function private.keep_story_texts() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  delete from private.story_texts s where s.log_id = new.id;
  insert into private.story_texts (log_id, version, title, subject, letters, marks)
  select new.id, v.version, v.title, concat_ws(' ', v.title, new.location),
    char_length(v.content), private.text_marks(private.plain_text(v.content))
  from private.versions_of(new.title, new.content, new.translations) v;
  if new.visibility = 'PUBLIC' then
    delete from private.story_writing w where w.log_id = new.id;
  end if;
  return null;
end;
$$;
revoke all on function private.keep_story_texts() from public, anon, authenticated;
create trigger keep_story_texts
  after insert or update of title, content, translations, location, visibility
  on public.travel_logs for each row execute function private.keep_story_texts();

insert into private.story_texts (log_id, version, title, subject, letters, marks)
select l.id, v.version, v.title, concat_ws(' ', v.title, l.location),
  char_length(v.content), private.text_marks(private.plain_text(v.content))
from public.travel_logs l
cross join lateral private.versions_of(l.title, l.content, l.translations) v;

-- Seconds only for a text written in one go: after a change nobody knows how long the
-- rest took, and it would look written too fast.
create function public.note_story_writing(p_story uuid, p_pasted integer, p_seconds integer default null)
returns void
language plpgsql security definer set search_path to ''
as $$
begin
  if not exists (select 1 from public.travel_logs l
                 where l.id = p_story and l.user_id = (select auth.uid())
                   and l.visibility = 'WAITING') then
    raise exception 'Not your waiting story' using errcode = '42501';
  end if;
  insert into private.story_writing as w (log_id, seconds, pasted)
  values (p_story, case when p_seconds is not null then least(greatest(p_seconds, 0), 1000000) end,
    least(greatest(p_pasted, 0), 100000))
  on conflict (log_id) do update set
    seconds = excluded.seconds,
    pasted = greatest(w.pasted, excluded.pasted);
end;
$$;
revoke all on function public.note_story_writing(uuid, integer, integer) from public, anon;
grant execute on function public.note_story_writing(uuid, integer, integer) to authenticated;

-- What is refused --------------------------------------------------------------------

create function private.links_in(p_text text) returns table (link text)
language sql immutable set search_path to ''
as $$
  select m[1] from regexp_matches(coalesce(p_text, ''), '((?:https?://|www\.)\S+)', 'gi') m;
$$;
revoke all on function private.links_in(text) from public;

-- Why nobody would want to read it, or null. Only what is obvious.
create function private.story_problem(p_text text) returns text
language plpgsql immutable set search_path to ''
as $$
declare
  plain text := private.plain_text(p_text);
  letters text := replace(plain, ' ', '');
  -- One long address of a map does not outweigh a text.
  links integer := (select coalesce(sum(least(char_length(l.link), 60)), 0)
                    from private.links_in(p_text) l);
  words text[] := (string_to_array(plain, ' '))[1:300];
  parts integer;
  different integer;
begin
  if links > char_length(letters) then
    return 'mostly_links';
  end if;
  if char_length(letters) < 20 then
    return 'text_empty';
  end if;
  if (select count(distinct c) from regexp_split_to_table(left(letters, 2000), '') c) < 6 then
    return 'text_repeats';
  end if;
  if cardinality(words) >= 30
     and (select count(distinct w) from unnest(words) w) * 5 < cardinality(words) then
    return 'text_repeats';
  end if;
  select count(*), count(distinct s.part) into parts, different
  from (select private.plain_text(p) as part
        from regexp_split_to_table(p_text, '[\n.!?。！？]+') p) s
  where char_length(s.part) >= 10;
  if parts >= 4 and different * 2 <= parts then
    return 'text_repeats';
  end if;
  return null;
end;
$$;
revoke all on function private.story_problem(text) from public;

-- A story with nearly the same text that the author may know about: a public one,
-- or their own. Others that wait or are private are never told.
create function private.same_story(p_author uuid, p_except uuid, p_text text)
returns table (id uuid, mine boolean)
language sql stable security definer set search_path to ''
as $$
  select l.id, l.user_id = p_author
  from (select private.text_marks(private.plain_text(p_text)) as marks) t
  join private.story_texts s on s.marks && t.marks
  join public.travel_logs l on l.id = s.log_id
  where l.id is distinct from p_except and (l.user_id = p_author or l.visibility = 'PUBLIC')
    and private.likeness(s.marks, t.marks) >= 0.6
  order by l.user_id = p_author desc, private.likeness(s.marks, t.marks) desc limit 1;
$$;
revoke all on function private.same_story(uuid, uuid, text) from public, anon, authenticated;

-- Runs after story_waits, by name, so WAITING is what the member asked to publish.
create function private.check_story() returns trigger
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := auth.uid();
  sent boolean := tg_op = 'INSERT' or old.visibility is distinct from 'WAITING';
  fresh boolean := private.new_account(me);
  v record;
  problem text;
  same record;
begin
  if not public.is_end_user_request() or new.visibility is distinct from 'WAITING'
     or (not sent and (new.title, new.content, new.translations)
           is not distinct from (old.title, old.content, old.translations)) then
    return new;
  end if;
  -- Two requests at once must not both find that there is no such text yet.
  perform pg_advisory_xact_lock(hashtextextended(me::text || ':story', 0));
  if sent and not coalesce(public.is_admin(me), false) then
    if not exists (select 1 from auth.users a
                   where a.id = me and a.email_confirmed_at is not null) then
      raise exception 'confirm_email' using errcode = '42501';
    end if;
    perform public.count_write(me::text, 'story_sent',
      case when fresh then 3 else 6 end, case when fresh then 5 else 12 end);
  end if;
  for v in select * from private.versions_of(new.title, new.content, new.translations) loop
    problem := private.story_problem(v.content);
    if problem is not null then
      raise exception using message = problem, errcode = '23514';
    end if;
    select s.id, s.mine into same
    from private.same_story(me, new.id, v.content) s;
    if same.id is not null then
      raise exception 'same_text' using errcode = '23514',
        detail = jsonb_build_object('id', same.id, 'mine', same.mine)::text;
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function private.check_story() from public, anon, authenticated;
create trigger story_worth_reading before insert or update on public.travel_logs
  for each row execute function private.check_story();

-- While somebody types a title: what is there on the same subject. Definer, because
-- the index on texts is behind row level security; so it says itself what is seen.
create function public.similar_stories(p_title text, p_place text default null, p_except uuid default null)
returns table (id uuid, title text, location text, mine boolean, author_id uuid)
language plpgsql stable security definer set search_path to ''
as $$
declare
  me uuid := auth.uid();
  asked text := left(concat_ws(' ', btrim(p_title), nullif(btrim(p_place), '')), 400);
begin
  if me is null or char_length(btrim(coalesce(p_title, ''))) < 5 then
    return;
  end if;
  return query
  select x.id, x.title, x.location, x.mine,
    case when not x.mine and private.sees_member(x.user_id) then x.user_id end
  from (
    select distinct on (l.id) l.id, s.title, l.location, l.user_id, l.user_id = me as mine,
      greatest(extensions.similarity(asked, s.subject),
        extensions.word_similarity(asked, s.subject)) as score
    from private.story_texts s join public.travel_logs l on l.id = s.log_id
    where (s.subject operator(extensions.%) asked or asked operator(extensions.<%) s.subject)
      and l.id is distinct from p_except
      and (l.user_id = me
        or (l.visibility = 'PUBLIC' and not public.members_blocked(l.user_id, me)))
    order by l.id, score desc
  ) x
  order by x.score desc, x.id limit 3;
end;
$$;
revoke all on function public.similar_stories(text, text, uuid) from public, anon;
grant execute on function public.similar_stories(text, text, uuid) to authenticated;

-- Hints for the administrator ------------------------------------------------------------

-- Set phrases that programs like more than people do, in the languages of the site.
-- Nothing recognises such a text for sure, and people use each of them too, so it
-- takes three different ones, and one more for every 2000 letters of a long text.
-- docs/administration.md describes it. Part of the Czech ones comes from
-- https://github.com/nowork-ai/anti-ai-slop-cz (MIT License, Copyright (c) 2026
-- Filip Dřímalka), part of the English ones from
-- https://github.com/jalaalrd/anti-ai-slop-writing (MIT). The others are our own.
create function private.set_phrases() returns table (language text, phrases text[])
language sql immutable set search_path to ''
as $$
  values
    ('en',
      array['delve into', 'delves into', 'delving into', 'tapestry of', 'a testament to',
        'nestled in', 'nestled between', 'nestled among', 'it''s worth noting that',
        'it''s important to note that', 'it is important to note that', 'let''s dive in',
        'let''s dive deeper', 'in the realm of', 'without further ado', 'unlock the power of',
        'in conclusion,', 'embark on a journey', 'embark on an unforgettable',
        'immerse yourself in', 'look no further', 'something for everyone', 'treasure trove of',
        'a symphony of', 'at its core,']),
    ('cs',
      array['stojí za zmínku, že', 'je důležité si uvědomit', 'je důležité poznamenat',
        'je důležité zmínit', 'ponořte se do', 'ponořme se do', 'pojďme se ponořit',
        'pojďme prozkoumat', 'je svědectvím', 'fascinující mozaik', 'sečteno a podtrženo',
        'celkově vzato', 'závěrem lze říci', 'skrytý klenot', 'skryté klenoty', 'skrytých klenotů',
        'nezapomenutelný zážitek', 'nezapomenutelné zážitky', 'nezapomenutelných zážitků',
        'dechberouc', 'přijde na své', 'si přijde každý', 'nepřeberné množství',
        'vydejte se na nezapomenuteln', 'vydejte se na dobrodruž']),
    ('de',
      array['in der heutigen schnelllebigen', 'es ist wichtig zu beachten, dass',
        'es ist erwähnenswert, dass', 'tauchen sie ein in', 'tauche ein in', 'tauchen wir ein in',
        'lassen sie uns eintauchen', 'lass uns eintauchen', 'ein zeugnis für',
        'ein wahres paradies für', 'ein verstecktes juwel', 'versteckte juwelen',
        'zusammenfassend lässt sich sagen', 'unvergessliche erlebnisse',
        'begeben sie sich auf eine', 'begib dich auf eine']),
    ('es',
      array['en el mundo actual, donde', 'en el vertiginoso mundo', 'es importante destacar que',
        'es importante tener en cuenta que', 'cabe destacar que', 'sumérgete en', 'sumérjase en',
        'adentrémonos en', 'un rico tapiz', 'una joya escondida', 'joyas escondidas',
        'en conclusión,', 'una experiencia inolvidable', 'embárcate en', 'ya seas un']),
    ('fr',
      array['dans le monde trépidant', 'dans un monde en constante évolution',
        'il est important de noter que', 'il convient de noter que', 'plongeons dans',
        'plongez dans', 'plongez au cœur', 'un véritable témoignage', 'une riche tapisserie',
        'un joyau caché', 'joyaux cachés', 'nichée au cœur', 'niché au cœur', 'en conclusion,',
        'une expérience inoubliable', 'que vous soyez un']),
    ('it',
      array['nel frenetico mondo', 'nel mondo di oggi, sempre più', 'è importante notare che',
        'vale la pena notare che', 'immergiti in', 'immergetevi in', 'immergiamoci in',
        'un ricco arazzo', 'una gemma nascosta', 'gemme nascoste', 'in conclusione,',
        'incastonato tra', 'incastonata tra', 'un''esperienza indimenticabile', 'che tu sia un',
        'intraprendi un viaggio']),
    ('nl',
      array['in de snelle wereld van vandaag', 'in de hedendaagse snelle',
        'het is belangrijk om op te merken dat', 'het is vermeldenswaard dat', 'duik in de wereld',
        'laten we duiken in', 'dompel jezelf onder in', 'een rijk tapijt', 'een verborgen parel',
        'verborgen pareltjes', 'kortom, of je nu', 'een onvergetelijke ervaring',
        'ga op avontuur en ontdek', 'genesteld tussen']),
    ('pl',
      array['w dzisiejszym szybko zmieniającym się', 'w dzisiejszych zabieganych czasach',
        'zanurz się w', 'zanurzmy się w', 'jest świadectwem', 'bogata mozaika', 'ukryty klejnot',
        'ukryte klejnoty', 'podsumowując, ', 'każdy znajdzie coś dla siebie',
        'niezapomniane wrażenia', 'niezapomniane przeżycia', 'wyrusz w podróż',
        'niezależnie od tego, czy jesteś']),
    ('pt',
      array['no mundo acelerado de hoje', 'no mundo atual, onde', 'é importante notar que',
        'é importante ressaltar que', 'vale ressaltar que', 'mergulhe em', 'mergulhe no',
        'mergulhe na', 'vamos mergulhar', 'uma rica tapeçaria', 'uma joia escondida',
        'joias escondidas', 'em conclusão,', 'uma experiência inesquecível', 'embarque numa',
        'embarque em uma', 'quer seja um']),
    ('ru',
      array['в современном быстро меняющемся', 'в современном динамичном', 'важно отметить, что',
        'погрузитесь в', 'давайте погрузимся', 'является свидетельством', 'богатый гобелен',
        'скрытая жемчужина', 'скрытые жемчужины', 'в заключение можно сказать',
        'каждый найдёт что-то', 'каждый найдет что-то', 'незабываемые впечатления',
        'отправьтесь в путешествие', 'независимо от того, являетесь ли вы']),
    ('tr',
      array['günümüzün hızlı tempolu', 'günümüzün hızla değişen', 'şunu belirtmek önemlidir',
        'kendinizi kaptırın', 'derinlemesine dalalım', 'bir kanıtıdır', 'zengin bir mozaik',
        'gizli bir mücevher', 'gizli hazineler', 'herkes için bir şeyler', 'unutulmaz bir deneyim',
        'unutulmaz bir yolculuğa', 'ister deneyimli bir']),
    ('vi',
      array['trong thế giới hối hả ngày nay', 'trong nhịp sống hối hả',
        'điều quan trọng cần lưu ý là', 'hãy cùng đi sâu vào', 'hãy đắm mình trong',
        'là minh chứng cho', 'bức tranh đa sắc màu', 'viên ngọc ẩn', 'viên ngọc quý ẩn mình',
        'trải nghiệm khó quên', 'bắt đầu hành trình khám phá']),
    ('th',
      array['ในโลกยุคปัจจุบันที่', 'ในโลกที่หมุนเร็ว', 'สิ่งสำคัญที่ควรทราบคือ',
        'เป็นที่น่าสังเกตว่า', 'ดื่มด่ำไปกับ', 'มาเจาะลึก', 'เป็นเครื่องพิสูจน์ถึง',
        'อัญมณีที่ซ่อนอยู่', 'อัญมณีที่ซ่อนเร้น', 'โดยสรุปแล้ว', 'ประสบการณ์ที่ยากจะลืมเลือน',
        'ออกเดินทางสู่การผจญภัย']),
    ('ja',
      array['現代の目まぐるしい', 'めまぐるしく変化する現代', '注目すべき点は', 'ことに注意することが重要です', 'に浸ってみましょう', '深く掘り下げてみましょう',
        'の証と言えるでしょう', '隠れた宝石', '結論として、', '忘れられない体験', '旅に出かけましょう', 'あなたが初心者であれ']),
    ('ko',
      array['오늘날 빠르게 변화하는', '현대 사회의 바쁜', '주목할 만한 점은', '유의하는 것이 중요합니다', '깊이 파헤쳐', '흠뻑 빠져보세요',
        '을 보여주는 증거입니다', '숨겨진 보석', '결론적으로,', '잊지 못할 경험을 선사', '여정을 떠나보세요', '초보자이든']),
    ('zh',
      array['在当今快节奏的', '在这个快节奏的', '值得注意的是', '让我们深入探讨', '让我们一起探索', '是最好的见证', '隐藏的宝石', '隐藏的瑰宝',
        '总而言之，', '综上所述，', '难忘的体验', '踏上一段']);
$$;
revoke all on function private.set_phrases() from public;

create function private.machine_phrases(p_text text) returns text[]
language sql immutable set search_path to ''
as $$
  with said as materialized (
    select regexp_replace(replace(lower(coalesce(p_text, '')), '’', ''''), '\s+', ' ', 'g') as text
  ), found as (
    select distinct w.phrase as label, 1 as points
    from said, private.set_phrases() l, unnest(l.phrases) w(phrase)
    where strpos(said.text, w.phrase) > 0
    union all
    select p.label, p.points
    from said, (values
      ('as an AI model', '\m(as an ai( language)? model|jako (umělá inteligence|jazykový model|ai model)|als ki-(modell|sprachmodell))\M', 3),
      ('whether you''re … or', '\mwhether you(''| a)re an? [^.!?]{3,60} or an?\M', 1),
      ('not just … but', '\m(it''s |is )not (just|only|merely) (about )?[^.!?]{3,80}\mbut\M', 1),
      ('in today''s … world', '\min today''s [a-z -]{3,30} (world|age|era|landscape)\M', 1),
      ('v dnešní … době', '\mv dnešní(m)? [a-zá-ž]+ (době|světě)\M', 1),
      ('nejde jen o …, ale o', '\m(nejde|není to) (jen|jenom|pouze) o [^.!?]{2,80}, ale (i |také )?o\M', 1),
      ('ať už jste … nebo', '\mať už jste [^.!?]{3,60} nebo\M', 1)
    ) as p(label, pattern, points)
    where said.text ~ p.pattern
    union all
    select '— × ' || d.dashes, 1
    from (select char_length(p_text) - char_length(replace(p_text, '—', '')) as dashes) d
    where d.dashes >= 5 and d.dashes * 400 >= char_length(p_text)
    union all
    select 'emoji místo odrážek', 1
    where (select count(*) from regexp_matches(p_text,
      '(?:^|\n)\s*(?:- )?[\u2705\u2728\u2B50\u27A1\U0001F300-\U0001FAFF]', 'g')) >= 3
  )
  select case when sum(f.points) >= greatest(3, char_length(p_text) / 2000)
    then array_agg(f.label order by f.label) else '{}' end
  from found f;
$$;
revoke all on function private.machine_phrases(text) from public;

-- Counted when asked for, so nothing about a member is stored as a verdict. Only for
-- the same posts as admin_waiting_posts. Texts others keep for themselves stay out, and
-- one that waits as well has no id, because its address opens only for its author.
create function public.admin_post_signals()
returns table (id uuid, kind text, amount integer, words text[],
               other_id uuid, other_title text)
language plpgsql stable security definer set search_path to ''
as $$
#variable_conflict use_column
begin
  perform private.require_admin();
  perform set_config('pg_trgm.similarity_threshold', '0.5', true);
  return query
  with waiting as materialized (
    select w.type, w.id, w.owner_id, concat_ws(E'\n', w.title, w.body,
      (select string_agg((v.value ->> 'title') || E'\n' || (v.value ->> 'content'), E'\n')
       from jsonb_each(w.translations) v)) as said
    from private.waiting_posts() w order by w.seen, w.id limit 50
  ), stories as materialized (
    select s.* from private.story_texts s join waiting w on w.type = 'story' and w.id = s.log_id
  ), alike as (
    select distinct on (m.log_id) m.log_id, o.title,
      case when l.visibility = 'PUBLIC' then o.log_id end as other,
      private.likeness(m.marks, o.marks) as score
    from stories m
    join private.story_texts o on o.marks && m.marks and o.log_id <> m.log_id
    join public.travel_logs l on l.id = o.log_id and l.visibility in ('PUBLIC', 'WAITING')
    where private.likeness(m.marks, o.marks) >= 0.2
    order by m.log_id, score desc
  ), same_subject as (
    select distinct on (m.log_id) m.log_id, o.title,
      case when l.visibility = 'PUBLIC' then o.log_id end as other,
      extensions.similarity(m.subject, o.subject) as score
    from stories m
    join private.story_texts o on o.subject operator(extensions.%) m.subject and o.log_id <> m.log_id
    join public.travel_logs l on l.id = o.log_id and l.visibility in ('PUBLIC', 'WAITING')
    where not exists (select 1 from alike a where a.log_id = m.log_id)
    order by m.log_id, score desc
  )
  select a.log_id, 'similar_text', round(a.score * 100)::integer, null::text[], a.other, a.title
  from alike a
  union all
  select a.log_id, 'similar_title', round(a.score * 100)::integer, null, a.other, a.title
  from same_subject a
  union all
  select w.id, 'links', n.links, null, null, null
  from waiting w cross join lateral (
    select count(*)::integer as links from private.links_in(w.said)) n
  where n.links > 3
  union all
  select w.id, 'new_account', extract(day from now() - a.created_at)::integer, null, null, null
  from waiting w join auth.users a on a.id = w.owner_id
  where a.created_at > now() - interval '7 days'
  union all
  -- Ten letters a second for a longer text is more than anybody types.
  select h.log_id, h.kind, h.amount, null, null, null
  from (
    select t.log_id,
      case when t.pasted >= 500 and t.pasted * 10 >= t.letters * 7 then 'pasted'
           when t.letters >= 500 and t.letters - t.pasted > t.seconds * 10 then 'fast' end as kind,
      case when t.pasted >= 500 and t.pasted * 10 >= t.letters * 7
           then least(round(100.0 * t.pasted / t.letters), 100)::integer
           else t.seconds end as amount
    from (select g.log_id, g.seconds, g.pasted,
            (select sum(s.letters)::integer from stories s
             where s.log_id = g.log_id) as letters
          from private.story_writing g join waiting w on w.id = g.log_id) t
  ) h where h.kind is not null
  union all
  select w.id, 'phrases', cardinality(f.words), f.words, null, null
  from waiting w cross join lateral (select private.machine_phrases(w.said) as words) f
  where cardinality(f.words) > 0;
  perform set_config('pg_trgm.similarity_threshold', '0.3', true);
end;
$$;
revoke all on function public.admin_post_signals() from public, anon;
grant execute on function public.admin_post_signals() to authenticated;

-- Links of members ---------------------------------------------------------------------

-- A name on the service, or an address of it. Earlier rows are not touched; the app
-- does not show what would not pass.
create function private.member_link_ok(p_service text, p_link text) returns boolean
language sql immutable set search_path to ''
as $$
  select char_length(p_link) <= 200 and case p_service
    when 'website' then
      p_link ~* '^https://([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9](/[^\s<>"\\]*)?$'
    when 'instagram' then p_link ~* '^((https://)?(www\.)?instagram\.com/)?@?[a-z0-9._]+/?$'
    when 'facebook' then
      p_link ~* '^((https://)?((www|m|web)\.)?facebook\.com/)?[a-z0-9._-]+/?$'
      or p_link ~* '^(https://)?((www|m|web)\.)?facebook\.com/((people|groups|pages)/[^\s<>"\\?#]+|profile\.php\?id=\d+)$'
    when 'youtube' then
      p_link ~* '^((https://)?((www|m)\.)?youtube\.com/)?(c/|user/|channel/)?@?[a-z0-9._-]+/?$'
    when 'tiktok' then p_link ~* '^((https://)?((www|m)\.)?tiktok\.com/)?@?[a-z0-9._-]+/?$'
    when 'linkedin' then
      p_link ~* '^((https://)?([a-z]{2,3}\.)?linkedin\.com/)?((in|company)/)?[^\s<>"\\?#/:@]+/?$'
    else false end;
$$;
revoke all on function private.member_link_ok(text, text) from public;

create function private.check_member_links() returns trigger
language plpgsql security definer set search_path to ''
as $$
declare
  links jsonb := new.profile_data -> 'social_media';
  wrong text;
begin
  if links is null or jsonb_typeof(links) = 'null'
     or (tg_op = 'UPDATE' and links is not distinct from old.profile_data -> 'social_media') then
    return new;
  end if;
  if jsonb_typeof(links) <> 'object' then
    raise exception 'bad_link' using errcode = '23514';
  end if;
  select e.key into wrong from jsonb_each(links) e
  where jsonb_typeof(e.value) <> 'null' and (jsonb_typeof(e.value) <> 'string'
    or (e.value <> '""' and not private.member_link_ok(e.key, e.value #>> '{}')))
  limit 1;
  if wrong is not null then
    raise exception 'bad_link' using errcode = '23514', detail = wrong;
  end if;
  return new;
end;
$$;
revoke all on function private.check_member_links() from public, anon, authenticated;
create trigger check_member_links before insert or update of profile_data on public.users
  for each row execute function private.check_member_links();

-- As before, with how the own stories were written.
create or replace function private.export_more(me uuid)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object(
    'profile_visibility', (select to_jsonb(v) from public.profile_visibility v
                           where v.user_id = me),
    -- Without the evidence, which belongs to somebody else.
    'reports', (select jsonb_agg(jsonb_build_object(
        'about', r.target_type, 'link', r.link, 'reason', r.reason,
        'details', r.details, 'created_at', r.created_at))
      from public.reports r where r.reporter_id = me),
    'employer_checks', (select jsonb_agg(to_jsonb(v) - 'name_key' - 'town_key')
      from public.employer_verifications v where v.member_id = me),
    'travel_plan_stops', (select jsonb_agg(to_jsonb(s)) from public.travel_plan_stops s
      join public.travel_plans p on p.id = s.plan_id where p.owner_id = me),
    'travel_plan_budgets', (select jsonb_agg(to_jsonb(b)) from public.travel_plan_budgets b
      join public.travel_plans p on p.id = b.plan_id where p.owner_id = me),
    'travel_plan_rides', (select jsonb_agg(to_jsonb(r)) from public.travel_plan_rides r
      join public.travel_plans p on p.id = r.plan_id where p.owner_id = me),
    'travel_plans_joined', (select jsonb_agg(jsonb_build_object(
        'plan_id', m.plan_id, 'role', m.role, 'joined_at', m.joined_at))
      from public.travel_plan_members m where m.user_id = me),
    'travel_plan_changes', (select jsonb_agg(jsonb_build_object(
        'plan_id', c.plan_id, 'action', c.action, 'subject', c.subject,
        'created_at', c.created_at))
      from public.travel_plan_changes c where c.actor_id = me),
    'travel_plan_links', (select jsonb_agg(to_jsonb(l) - 'token_hash')
      from public.travel_plan_links l
      join public.travel_plans p on p.id = l.plan_id where p.owner_id = me),
    'trip_contacts', (select jsonb_agg(to_jsonb(c)) from public.trip_contacts c
      join public.travel_plans p on p.id = c.plan_id where p.owner_id = me),
    'boosts', (select jsonb_agg(to_jsonb(o) - 'session_id' - 'payment_intent')
      from public.boost_orders o where o.owner_id = me),
    'invites', (select jsonb_agg(jsonb_build_object(
        'by', case when r.referrer_id = me then 'me' else 'another member' end,
        'created_at', r.created_at, 'counted_at', r.qualified_at))
      from public.referrals r where me in (r.referrer_id, r.referred_user_id)),
    'promotion_credits', (select jsonb_agg(to_jsonb(c) - 'referral_id')
      from public.promotion_credits c where c.member_id = me),
    'experience', (select jsonb_agg(to_jsonb(x)) from public.member_experiences x where x.member_id = me),
    'questions', (select jsonb_agg(to_jsonb(x) - 'search') from public.questions x where x.author_id = me),
    'answers', (select jsonb_agg(to_jsonb(x)) from public.question_answers x where x.author_id = me),
    'question_comments', (select jsonb_agg(to_jsonb(x)) from public.question_comments x where x.author_id = me),
    'answer_votes', (select jsonb_agg(x.answer_id) from public.answer_votes x where x.member_id = me),
    'story_writing', (select jsonb_agg(to_jsonb(w)) from private.story_writing w
      join public.travel_logs l on l.id = w.log_id where l.user_id = me)
  );
$function$;
