# Questions and answers

- **Reading:** row policies leave out what a moderator took down. The column with
  the author is not readable; `public_questions`, `public_answers` and
  `public_question_comments` add the name of an author whose profile the reader
  may see.
- **Writing:** only through functions (`save_question`, `save_answer`,
  `save_question_comment`, `delete_question_post`, `vote_answer`,
  `accept_answer`).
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
- **Tips under guides** are answers too. Every guide has a row in `questions`
  with its address in `guide_slug` and without an author. `public_questions`
  leaves these rows out. A new guide needs such a row in a migration, or it has no
  place for tips; `tests/unit/guides.test.ts` checks it. Hiding the row closes
  the tips of one guide. A tip is published after an administrator approved it, see
  [administration.md](administration.md).
