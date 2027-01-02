-- Articles: limits, texts nobody needs twice, similar ones, signals and links of members.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(74);

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('00000000-0000-4000-8000-000000000001', 'author@example.test', now(), now() - interval '1 year'),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', now(), now() - interval '1 year'),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', now(), now() - interval '1 year'),
  ('00000000-0000-4000-8000-000000000004', 'new@example.test', now(), now()),
  ('00000000-0000-4000-8000-000000000005', 'unconfirmed@example.test', null, now() - interval '1 year');
insert into public.users (id, email, name, is_visible_in_community)
select a.id, a.email, split_part(a.email, '@', 1), true from auth.users a
where a.email like '%@example.test' on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = '00000000-0000-4000-8000-000000000003';

create temporary table texts (name text primary key, body text);
grant select on texts to authenticated, anon;
insert into texts values
  ('picking', 'We picked mandarins near Gayndah for seven weeks. The farm paid by the bin, and a good pair filled four bins before lunch. Bring gloves, because the branches scratch. The hostel in town took a bond of two hundred dollars and gave it back on the last day. On Sundays everybody drove to the river, and somebody always brought a guitar.'),
  ('van', 'Our van broke down between Broome and Derby, where the phone has no signal for hours. A road train stopped, and the driver called his friend with a tow truck. The repair cost six hundred dollars and took three days. Since then we carry a spare belt, ten litres of water and a paper map. Buy the van from somebody who shows you the receipts.'),
  ('secret', 'Nobody should read this yet. I want to leave the farm in March because the boss keeps our passports, and I am collecting photographs of the payslips before I go to the union in Brisbane. My sister knows where I am and she calls every evening at eight.');

-- A story of another member that is private, one that waits and one that is public.
insert into public.travel_logs (id, user_id, title, content, location, visibility)
select v.id::uuid, '00000000-0000-4000-8000-000000000002', v.title, t.body, v.place, v.visibility
from (values
  ('20000000-0000-4000-8000-000000000001', 'Mandarin picking in Gayndah', 'picking', 'Gayndah, Queensland', 'PUBLIC'),
  ('20000000-0000-4000-8000-000000000002', 'Leaving the farm in March', 'secret', 'Brisbane', 'PRIVATE'),
  ('20000000-0000-4000-8000-000000000003', 'Broken van near Broome', 'van', 'Broome', 'WAITING')
) v(id, title, name, place, visibility) join texts t on t.name = v.name;

-- Similar stories -------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select results_eq($$select id, mine, author_id from public.similar_stories('Picking mandarins', 'Gayndah')$$,
  $$values ('20000000-0000-4000-8000-000000000001'::uuid, false, '00000000-0000-4000-8000-000000000002'::uuid)$$,
  'a public story on the same subject is offered');
select is_empty($$select 1 from public.similar_stories('Leaving the farm in March', 'Brisbane')$$,
  'a private one of another member is not');
select is_empty($$select 1 from public.similar_stories('Broken van near Broome', 'Broome')$$,
  'nor one that waits');
select is_empty($$select 1 from public.similar_stories('Surf lessons for beginners', 'Raglan')$$,
  'nor one about something else');
select is_empty($$select 1 from public.similar_stories('Mand')$$, 'a few letters are not a subject');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select results_eq($$select id, mine from public.similar_stories('Leaving the farm', 'Brisbane')$$,
  $$values ('20000000-0000-4000-8000-000000000002'::uuid, true)$$, 'the author finds their own private one');
select is_empty($$select 1 from public.similar_stories('Leaving the farm', 'Brisbane',
  '20000000-0000-4000-8000-000000000002')$$, 'but not the one that is being edited');
reset role;
insert into public.member_blocks (blocker_id, blocked_id) values
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select is_empty($$select 1 from public.similar_stories('Picking mandarins', 'Gayndah')$$,
  'members who blocked each other are not brought together');
reset role;
delete from public.member_blocks;
update public.users set is_visible_in_community = false where id = '00000000-0000-4000-8000-000000000002';
set local role authenticated;
select results_eq($$select id, author_id from public.similar_stories('Picking mandarins', 'Gayndah')$$,
  $$values ('20000000-0000-4000-8000-000000000001'::uuid, null::uuid)$$,
  'who hides their profile is not offered for a message');
select throws_ok('select * from private.story_texts', '42501', null, 'the texts for comparing are closed');
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok($$select * from public.similar_stories('Picking mandarins')$$, '42501', null,
  'a guest does not ask');

-- What is refused -------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
create function pg_temp.send(p_title text, p_text text, p_visibility text default 'WAITING',
  p_translations jsonb default '{}') returns uuid language sql as $$
  insert into public.travel_logs (user_id, title, content, visibility, translations)
  values (auth.uid(), p_title, p_text, p_visibility, p_translations) returning id; $$;
create function pg_temp.refusal(p_text text, p_translations jsonb default '{}') returns text
language plpgsql as $$
declare told text; more text;
begin
  perform pg_temp.send('Try', p_text, 'WAITING', p_translations);
  return 'accepted';
exception when others then
  get stacked diagnostics told = message_text, more = pg_exception_detail;
  return concat_ws(' ', told, nullif(more, ''));
end; $$;
select is(pg_temp.refusal((select body from texts where name = 'picking')),
  'same_text {"id": "20000000-0000-4000-8000-000000000001", "mine": false}',
  'the same text is refused and leads to the one that exists');
select is(pg_temp.refusal((select replace(body, 'seven weeks', '8 weeks') || E'\n\nHave fun!'
  from texts where name = 'picking')),
  'same_text {"id": "20000000-0000-4000-8000-000000000001", "mine": false}', 'so is nearly the same');
select is(pg_temp.refusal('Something else that is long enough to be read.', jsonb_build_object('cs',
  jsonb_build_object('title', 'x', 'content', (select body from texts where name = 'picking')))),
  'same_text {"id": "20000000-0000-4000-8000-000000000001", "mine": false}',
  'also when it hides in another language');
select is(pg_temp.refusal((select body from texts where name = 'secret')), 'accepted',
  'a private story of another member is not given away');
select is(pg_temp.refusal((select body from texts where name = 'van')), 'accepted',
  'nor one that waits');
delete from public.travel_logs where title = 'Try';
select is(pg_temp.refusal('  '), 'text_empty', 'an empty text is refused');
select is(pg_temp.refusal(null), 'text_empty', 'and a missing one');
select is(pg_temp.refusal('Nice trip!'), 'text_empty', 'and two words');
select is(pg_temp.refusal(repeat('a', 400)), 'text_repeats', 'one letter is no text');
select is(pg_temp.refusal(repeat('great cheap tour ', 40)), 'text_repeats', 'nor a few words again and again');
select is(pg_temp.refusal((select repeat(body || E'\n', 2) from texts where name = 'van')),
  'text_repeats', 'nor a text pasted twice');
select is(pg_temp.refusal('Look here https://example.com/a/very/long/address/of/a/shop and www.example.org/shop'),
  'mostly_links', 'a list of links is refused');
select is(pg_temp.refusal('We slept at a camp by the river and paid ten dollars. The map is at https://example.com/camp'),
  'accepted', 'a text with a link is not');
select is(pg_temp.refusal('我们在农场工作了三个月，每天早上五点起床摘苹果，周末去海边游泳。老板很好，住宿便宜。'),
  'accepted', 'languages without spaces are fine');
select lives_ok($$select pg_temp.send('Note', 'x', 'PRIVATE')$$, 'a private note may be anything');
select throws_ok($$update public.travel_logs set visibility = 'PUBLIC' where title = 'Note'$$,
  '23514', 'text_empty', 'until it is to be published');

-- Their own text again: the one that exists is there for editing.
select pg_temp.send('Mine', 'A quiet beach south of Exmouth where turtles come at night in December.', 'PRIVATE');
select is(pg_temp.refusal('A quiet beach south of Exmouth, where turtles come at night in December!'),
  (select 'same_text {"id": "' || id || '", "mine": true}' from public.travel_logs where title = 'Mine'),
  'a second copy of an own private text leads to the first');
select lives_ok($$update public.travel_logs set visibility = 'WAITING' where title = 'Mine'$$,
  'which can be sent');
select lives_ok($$update public.travel_logs set content = content || ' Bring a red light.' where title = 'Mine'$$,
  'and corrected while it waits');

-- Limits ------------------------------------------------------------------------------
reset role;
delete from public.write_log;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select lives_ok(format($$select pg_temp.send('New', 'Report number %s about the town and its harbour.')$$, n),
  'a new account sends story ' || n) from generate_series(1, 3) n;
select throws_ok($$select pg_temp.send('New', 'One more report about the lighthouse on the cape.')$$,
  'PT429', null, 'and has to wait with the fourth');
select lives_ok($$select pg_temp.send('New', 'Kept for later', 'PRIVATE')$$, 'saving for oneself goes on');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok(format($$select pg_temp.send('Old', 'Letter %1$s: I met driver %1$s and we shared %1$s tins of beans.')$$, n),
  'an older account sends story ' || n) from generate_series(1, 6) n;
select throws_ok($$select pg_temp.send('Old', 'Another letter about ferries and their timetables.')$$,
  'PT429', null, 'and stops at six an hour');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000005", "role": "authenticated"}';
select throws_ok($$select pg_temp.send('No', 'Written before the address was confirmed by anybody.')$$,
  '42501', 'confirm_email', 'without a confirmed address nothing is sent');

-- Signals -------------------------------------------------------------------------------
select throws_ok('select * from public.admin_post_signals()', '42501', null,
  'members do not read the signals');
select throws_ok($$select public.note_story_writing('20000000-0000-4000-8000-000000000003', 1, 1)$$,
  '42501', null, 'nor write about stories of others');
reset role;
set local request.jwt.claims = '';
delete from public.travel_logs where user_id <> '00000000-0000-4000-8000-000000000002';
insert into public.travel_logs (id, user_id, title, content, visibility) values
  ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Plain ferry diary',
   'The ferry to Tasmania leaves in the evening. We slept on the floor and woke up in Devonport.', 'WAITING'),
  ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'Copy',
   (select body || ' We later moved to Bundaberg for tomatoes, which paid less, and then to Mildura for grapes in the heat of February.' from texts where name = 'picking'), 'WAITING'),
  ('30000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000004', 'Links',
   'https://a.example https://b.example https://c.example www.d.example', 'WAITING'),
  ('30000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'Secret',
   (select body from texts where name = 'secret'), 'WAITING');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok($$select public.note_story_writing('30000000-0000-4000-8000-000000000001', 0, 60)$$,
  'the author says how it was written');
select public.note_story_writing('30000000-0000-4000-8000-000000000002', 100000, 5);
select is((public.export_my_data() -> 'story_writing' -> 0 ->> 'seconds')::int, 60,
  'and finds it in the copy of their data');
select public.note_story_writing('30000000-0000-4000-8000-000000000001', 0);
select is(public.export_my_data() -> 'story_writing' -> 0 ->> 'seconds', null,
  'after a change nobody knows how long it took');
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok('select * from public.admin_post_signals()', '42501', null, 'guests neither');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
create temporary table found as select * from public.admin_post_signals();
select is_empty($$select kind from found where id = '30000000-0000-4000-8000-000000000001'$$,
  'an ordinary text has no signal');
select results_eq($$select kind, other_id from found where id = '30000000-0000-4000-8000-000000000002' order by kind$$,
  $$values ('pasted', null::uuid), ('similar_text', '20000000-0000-4000-8000-000000000001'::uuid)$$,
  'an extended copy shows what it is like, and that it was pasted');
select bag_eq($$select kind from found where id = '30000000-0000-4000-8000-000000000003'$$,
  array['links', 'new_account'], 'links and a new account are said');
select is_empty($$select 1 from found where other_id = '20000000-0000-4000-8000-000000000002'$$,
  'the administrator does not learn about a private text');
select lives_ok($$select public.admin_decide_post(w.type, w.id, w.seen, true)
  from public.admin_waiting_posts() w where w.title = 'Copy'$$, 'a signal does not stop an approval');
reset role;
select is_empty($$select 1 from private.story_writing where log_id = '30000000-0000-4000-8000-000000000002'$$,
  'how it was written is forgotten once it is published');
insert into public.travel_logs (id, user_id, title, content, visibility)
select '30000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000004', 'Again', content, 'WAITING'
from public.travel_logs where id = '30000000-0000-4000-8000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select throws_ok($$select public.note_story_writing('30000000-0000-4000-8000-000000000002', 0)$$,
  '42501', null, 'nothing is kept about a published story');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select results_eq($$select other_title, other_id from public.admin_post_signals()
  where id = '30000000-0000-4000-8000-000000000005' and kind = 'similar_text'$$,
  $$values ('Plain ferry diary', null::uuid)$$, 'two that wait are said without a link');
select is_empty($$select 1 from public.admin_post_signals() where kind = 'fast'$$,
  'an unknown time is no signal');
reset role;
set local request.jwt.claims = '';

-- Phrases. The first texts are how people write, with none, one or two of the phrases.
select is(private.machine_phrases(t), '{}', 'written by a person: ' || left(t, 30)) from (values
  ('Do Cairns jsme dorazili v noci a hostel byl plný. Spali jsme v autě u pláže, ráno nás vzbudil strážník a poslal nás do kempu za 15 dolarů. Druhý den jsme našli práci na banánech.'),
  ('Na farmě u Gattonu nám platili 28 dolarů na hodinu. Vstávali jsme ve čtyři a odpoledne bylo volno. Stojí za zmínku, že autobus jezdí jen v úterý, takže jsme si koupili staré auto.'),
  ('Závěrem lze říci, že bych jela znovu. Skrytý klenot je kemp u Denhamu. Samozřejmě pršelo, navíc nás okradli, takže jsme využili pomoc sousedů.'),
  ('The lookout is a hidden gem and there is something for everyone, but take water. We paid $12 for the camp and the showers were cold. It''s worth noting that the road floods.'),
  ('Wir haben drei Monate auf einer Kiwi-Farm gearbeitet. Es ist wichtig zu beachten, dass der Bus sonntags nicht fährt. Das Hostel war laut, aber billig.'),
  ('Nous avons travaillé dans les vignes près de Mildura. Il est important de noter que la caution est de 200 dollars. Le patron était sympa.')
) x(t);
select ok(cardinality(private.machine_phrases(t)) >= 3, 'typical for a program: ' || left(t, 30)) from (values
  ('V dnešní uspěchané době touží každý po úniku. Pojďme se ponořit do kouzla Austrálie! Nejde jen o cestu, ale o objevování sebe sama. Ať už jste dobrodruh nebo milovník klidu, na své si přijde každý. Sečteno a podtrženo, čeká vás nezapomenutelný zážitek.'),
  ('Nestled between lush hills, Byron Bay has something for everyone. Whether you’re a seasoned surfer or a beginner, immerse yourself in its markets. In conclusion, it is a testament to coastal life.'),
  ('In der heutigen schnelllebigen Welt sehnen wir uns nach Ruhe. Tauchen Sie ein in die Welt des Outbacks. Zusammenfassend lässt sich sagen, dass Darwin ein verstecktes Juwel ist.'),
  ('Dans un monde en constante évolution, voyager fait du bien. Plongeons dans la magie de Perth, un joyau caché. En conclusion, une expérience inoubliable.'),
  ('在当今快节奏的生活中，旅行让人放松。让我们一起探索珀斯，这颗隐藏的宝石。总而言之，这是一次难忘的体验。')
) x(t);
-- A long text needs more of them: three in twenty thousand letters say nothing.
select is(private.machine_phrases('A hidden gem. ' || repeat('We drove on. ', 1500)
  || 'Look no further. A treasure trove of shells. Nestled in the dunes. Something for everyone.'),
  '{}', 'a few phrases in a long text are no signal');
select ok((select count(*) = 16 and bool_and(cardinality(p.phrases) between 8 and 30) from private.set_phrases() p),
  'every language of the site has a short list');

-- Links of members ------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
create function pg_temp.link(p_service text, p_link text) returns void language sql as $$
  update public.users set profile_data = jsonb_build_object('social_media', jsonb_build_object(p_service, p_link))
  where id = auth.uid(); $$;
select lives_ok($$select pg_temp.link('website', 'https://my-blog.example.org/en?a=1'),
  pg_temp.link('instagram', '@alex.on.tour'), pg_temp.link('instagram', 'https://www.instagram.com/alex/'),
  pg_temp.link('facebook', 'facebook.com/alex'), pg_temp.link('facebook', 'https://www.facebook.com/profile.php?id=12'),
  pg_temp.link('youtube', 'https://www.youtube.com/@alex'), pg_temp.link('tiktok', 'https://www.tiktok.com/@alex'),
  pg_temp.link('linkedin', 'https://cz.linkedin.com/in/alex'), pg_temp.link('instagram', '')$$,
  'names and addresses of the right service are kept');
create function pg_temp.kept(p_service text, p_link text) returns text language plpgsql as $$
begin perform pg_temp.link(p_service, p_link); return p_service || ' ' || p_link;
exception when check_violation then return null; end; $$;
select is_empty($$select k from (values ('website', 'http://example.org'), ('website', 'javascript:alert(1)'),
    ('website', 'https://user@evil.example/'), ('website', 'https://localhost/'),
    ('instagram', 'https://evil.example/instagram.com/alex'), ('instagram', 'https://instagram.com.evil.example/a'),
    ('facebook', 'https://l.facebook.com/l.php?u=https://evil.example'), ('facebook', 'http://facebook.com/a'),
    ('youtube', 'https://www.youtube.com/redirect?q=https://evil.example'), ('tiktok', 'https://eviltiktok.com/@a'),
    ('linkedin', 'https://www.linkedin.com/redir/redirect?url=x'), ('myspace', 'https://myspace.com/a')) v(s, l),
  lateral pg_temp.kept(v.s, v.l) k where k is not null$$, 'everything else is refused');
select lives_ok($$update public.users set profile_data = '{"social_media": {}}', bio = 'Hi' where id = auth.uid()$$,
  'and the links can be taken off');

select * from finish();
rollback;
