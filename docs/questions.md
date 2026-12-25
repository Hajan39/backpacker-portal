# Questions and answers

- **Reading:** through `public_questions`, `public_answers` and
  `public_question_comments`. They leave out what a moderator took down, and the
  name of an author whose profile is not public.
- **Writing:** only through functions (`save_question`, `save_answer`,
  `save_question_comment`, `delete_question_post`, `vote_answer`,
  `accept_answer`). Nobody has rights to the tables.
- **Signals:** one vote per member, none for one's own answer, none from an
  account made in the last 24 hours. Only whoever asked accepts an answer, and
  never their own.
- **Spam:** limits per hour and day, three links per text and none in the first
  24 hours, no repeated texts, no answers between members who blocked each
  other. Texts are shown as they are, links are not clickable.
- **History:** `question_revisions` keeps earlier texts for the author and the
  moderators, because what somebody removed should not stay public. Deleting a
  post deletes its history.
- **Moderation:** reports in `/admin/reports`. Taking down sets `hidden_at`; to
  bring a post back, empty it in the database.
- **Search engines:** only questions with an answer are in the sitemap and may
  be indexed (`api/_seo.ts`, `api/sitemap.ts`).
- **Deleting an account** deletes the answers, comments and votes. A question
  others answered keeps its title without text and author.
