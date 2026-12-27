-- Tips of members under a guide.
--
-- A tip is an answer to a question without an author that belongs to the guide.
-- Limits, blocks, reports, hiding, history, export and deletion of an account
-- hold for it as for every answer. A new guide needs a row here as well.

alter table public.questions add column guide_slug text unique
  check (guide_slug ~ '^[a-z0-9-]{3,80}$');
grant select (guide_slug) on public.questions to anon, authenticated;

insert into public.questions (guide_slug, title, country_code, language, search) values
  ('working-holiday-australia', 'Tips for the guide: working holiday in Australia', 'AU', 'en', ''),
  ('working-holiday-new-zealand', 'Tips for the guide: working holiday in New Zealand', 'NZ', 'en', ''),
  ('working-holiday-canada', 'Tips for the guide: working holiday in Canada', 'CA', 'en', ''),
  ('working-holiday-united-kingdom', 'Tips for the guide: UK Youth Mobility Scheme', 'GB', 'en', ''),
  ('working-holiday-ireland', 'Tips for the guide: working holiday in Ireland', 'IE', 'en', ''),
  ('working-holiday-japan', 'Tips for the guide: working holiday in Japan', 'JP', 'en', ''),
  ('first-seasonal-job', 'Tips for the guide: first seasonal job', 'AU', 'en', ''),
  ('avoid-job-scams', 'Tips for the guide: job scams abroad', 'AU', 'en', ''),
  ('ski-season-jobs', 'Tips for the guide: ski season jobs', 'CA', 'en', ''),
  ('buying-a-car-in-australia', 'Tips for the guide: buying a car in Australia', 'AU', 'en', ''),
  ('road-trip-apps-australia-new-zealand', 'Tips for the guide: apps for a road trip', 'AU', 'en', '');

-- The list of questions, the sitemap and the pages for search engines read this
-- view. The rows of guides are no questions, so they stay out.
create or replace view public.public_questions with (security_invoker = on) as
select q.id, q.title, q.body, q.country_code, q.place, q.context, q.tags, q.language,
  q.accepted_answer_id, q.answer_count, q.search, q.created_at, q.updated_at, q.edited_at,
  d.author_id, d.author_name, d.mine,
  (select coalesce(jsonb_agg(jsonb_build_object('body', x.body, 'helpful', x.helpful,
      'accepted', x.id = q.accepted_answer_id, 'created_at', x.created_at)), '[]'::jsonb)
   from (select a.id, a.body, a.helpful, a.created_at from public.question_answers a
         where a.question_id = q.id
         order by a.id = q.accepted_answer_id desc nulls last, a.helpful desc, a.created_at
         limit 10) x) as top_answers
from public.questions q left join lateral private.post_details('question', q.id) d on true
where q.guide_slug is null;
