# Functions that run with the rights of their owner

`SECURITY DEFINER` functions skip row level security, so each must decide by
itself who may do what. This is the review of all of them (issue #31), made from
the schema after `20261224200000_rental_hardening.sql`. Reviewed by the AI agent
that maintains the code; no second person has checked it.

What holds for all of them:

- Who is asking comes from `auth.uid()`. An id sent by the caller is only ever
  compared with it.
- None puts text from the caller together into SQL.
- `search_path` is either empty or `public, pg_temp`.
- `EXECUTE` is granted by name; `PUBLIC` has none on functions for members.

`tests/e2e/signed-in-privacy.spec.ts` and `signed-in-rentals.spec.ts` call them
as nobody, as a stranger and as the other side. A new function belongs in this
table and in the list in the first of them.

## Callable from outside

| Function | Who | Takes | Gives or does | Rule | Result |
| --- | --- | --- | --- | --- | --- |
| `private.is_for_rent` | everybody | A listing id | Yes/no: offered for rent and not deleted | Public information | OK |
| `private.offered_for_rent` | everybody | – | Ids of listings that are offered | Public information | OK |
| `private.rental_photo` | everybody | File name, action | Yes/no | Owner or borrower of the rental named in the path; deleting only own files, not while the thing is out | Adding removed: only `api/rental-photo` |
| `approved_employer_reviews` | everybody | – | Approved reviews; the author only when they chose to be named | Status is approved | OK |
| `approved_employers` | everybody | – | Employers with approved reviews | Status is approved | OK |
| `employer_for_job` | everybody | Name, town, country | The public employer page that fits | Status is approved | OK |
| `get_referral_count` | everybody | A member id | A number | The profile is visible to the caller | **Fixed**: answered for hidden and deleted members too |
| `accept_invite` | signed in | Id of the inviter, optional | Whether the invitation counts | Own new account with a confirmed e-mail, once; the inviter exists and is not blocked | OK |
| `use_promotion_credit` | signed in | A reward and an advert | Until when it is promoted | Both belong to the caller; the advert is for sale and not promoted | OK |
| `get_user_profile` | everybody | A member id | Public part of a profile, never the e-mail | Visible, own, or `private.deals_with` | **Fixed**: see below |
| `get_user_rating` | everybody | A member id | Average and number of reviews | Same as the profile | **Fixed**: see below |
| `member_reviews` | everybody | A member id | Ratings: stars, words, date, sale or loan; never the author or the deal | Same as the profile; verified and not taken down | OK |
| `member_portfolio` | everybody | A member id | Experience in the sections the member switched on, public stories and checked employers when switched on, whether search engines may keep the profile | Same as the profile; entries taken down are left out | OK |
| `member_trust` | everybody | A member id | Month of joining, whether the e-mail is confirmed, ratings; the number of deals only when the member shows it | Same as the profile | OK |
| `rental_busy_days` | everybody | A listing id | Taken days, without who or why | Listing is offered | OK |
| `subscribe_newsletter` | everybody | E-mail, language, filter | That an e-mail is on its way. Only the owner of the account learns that they subscribe already | Double opt-in | OK |
| `accept_offer` | members | Offer, price, currency | Accepts the offer | Caller is the seller, or the buyer accepting a counter-offer; the price is the one they saw | OK |
| `advance_rental` | members | Rental, new state | Handover, return, completion | Caller is the right side for the step | OK |
| `answer_rental` | members | Rental, the terms seen | Approves or declines | Caller owns the thing; terms unchanged | OK |
| `answer_ride_request` | members | Request, answer | Accepts or declines | Caller is the driver | OK |
| `cancel_rental` | members | Rental | Cancels | Caller is owner or borrower; not once handed over | OK |
| `change_rental_days` | members | Rental, days, terms | Changes a waiting request | Caller is the borrower | OK |
| `create_report` | members | Kind and id of a thing, reason, words | Writes a report with a copy of the thing; true, or false when it was reported already | Caller has a profile, does not own the thing; 10 an hour, 20 a day; the reporter gets nothing of the copy | OK |
| `admin_overview`, `admin_members`, `admin_member`, `admin_content`, `admin_messages`, `admin_feedback`, `admin_history` | members | Filters, a member id | What the pages in `/admin` show; never messages, private stories or plans; the e-mail only for one member | `private.require_admin()` | OK |
| `admin_post_signals` | members | – | Hints about the posts that wait, with a reason for each | `private.require_admin()`; private texts of others are left out | OK |
| `admin_waiting_posts`, `admin_decide_post` | members | Nothing; kind, id, time it was read, decision, reason | Posts that wait; publishes one or sends it back | `private.require_admin()`; refused when the post changed since; written into the log | OK |
| `admin_save_boost_price`, `admin_boost_discounts`, `admin_add_boost_discount`, `admin_end_boost_discount` | members | Price, discount, id, time it was read | Sets what promotion costs and its discounts | `private.require_admin()`; checks of the tables; written into the log | OK |
| `admin_job_promotions`, `admin_promote_job` | members | The job, last day, note | Reads and sets which jobs are highlighted | `private.require_admin()`; refuses imported, hidden and expired jobs; written into the log | OK |
| `admin_faq`, `admin_save_faq`, `admin_set_faq`, `admin_move_faq` | members | Texts, id, time it was read, action | Reads, adds, changes, publishes, hides, orders and deletes the added frequent questions | `private.require_admin()`; refused when the question changed since; written into the log | OK |
| `admin_ads`, `admin_save_ad`, `admin_set_ad` | members | The advert, id, time it was read, action | Reads, adds, changes, publishes, hides and deletes adverts of partners | `private.require_admin()`; refused when the advert changed since; written into the log | OK |
| `admin_ignore_seo_finding` | members | Id, whether to ignore it | Puts a finding of the weekly check of our pages aside or takes it back | `private.require_admin()`; refused when it changed since; written into the log | OK |
| `admin_mail_texts`, `admin_save_mail_texts` | members | Language, texts by name, what they were when read | Reads and changes the words of e-mails, or puts the usual ones back | `private.require_admin()`; refused when a text changed since; lengths and `{{reason}}` checked by the table; written into the log | OK |
| `admin_claim_test_mail` | members | Name of the e-mail, language | Counts a trial e-mail before the server sends it | `private.require_admin()`; at most 30 a day for the whole site; the log does not keep the address | OK |
| `story_ratings` | everybody | Up to 100 story ids | Numbers of thumbs up and down, never who gave them | The story is public | OK |
| `admin_hide`, `admin_restore`, `admin_set_message`, `admin_set_feedback` | members | Kind and id, reason | Hides or returns one thing, moves a message or feedback | `private.require_admin()`; written into the log | OK |
| `private.remember_block`, `private.keep_block` | nobody, called by `delete_my_account` and a trigger on `users` | An account | Keeps a block for the address of a deleted account and gives it to a new one | Only a confirmed address; no grants | OK |
| `admin_remove_photos`, `admin_photos_to_delete` | members | Kind and id, addresses of its photos, reason | Takes photos off a thing and allows their files to be deleted; the files that are left | `private.require_admin()`; only files in the folder of the author or an earlier seller, for a place to stay only files the author uploaded | OK |
| `private.may_delete_photo` | members | A file | Yes/no, for administrators | `is_admin(auth.uid())` | OK |
| `admin_block_member`, `admin_unblock_member`, `admin_set_role`, `admin_clean_profile` | members | Member, reason | Blocks, gives rights, clears a profile | `private.member_to_manage`: an administrator, asked again under a lock, never about themselves; an administrator cannot be blocked | OK |
| `private.is_account_blocked`, `private.hidden_ids` | members, everybody | A member id; a kind | Yes/no; ids of hidden feedback | For policies; the schema is not in the API | OK |
| `run_admin_schedule` | nobody | – | Ends blocks that ran out, forgets what is old | Only the daily job | OK |
| `decide_report` | members | Report, the version read, status, note, take down, reason for the author | Moves a report and can take the thing down | `is_admin(auth.uid())`; refused when somebody decided meanwhile | OK |
| `checked_employers`, `job_checked_since` | everybody | –, a job id | The day a moderator checked the employer | Only adverts by the checked member for that business and country; no evidence, no member | OK |
| `decide_employer_check` | members | Request, the version read, status, reason | Approves, rejects or revokes | `is_admin(auth.uid())`; not one's own request; refused when it changed meanwhile | OK |
| `job_signals` | members | – | Adverts matching simple rules, with the rule | `is_admin(auth.uid())` | OK |
| `request_employer_check` | members | Business, register link, position, note | Writes or changes own request, which then waits | `auth.uid()`; five an hour, five businesses | OK |
| `withdraw_employer_check` | members | Request | Deletes own request with its evidence | `auth.uid()` | OK |
| `accept_plan_invite`, `plan_invite` | members | Secret of an invitation | Joins the plan in the role of the invitation; shows its title, owner and role | 244 random bits, only a hash stored, ends, revocable; not between members who blocked each other | OK |
| `create_plan_link`, `revoke_plan_link`, `set_plan_member` | members | Plan, person, role, days | Links and people of a plan | Only the owner; at most 10 links and 50 people | OK |
| `save_plan_stop`, `move_plan_stop`, `delete_plan_stop` | members | Plan, stop, the version read | Stops of a plan | Owner or editor; refused when the stop changed meanwhile | OK |
| `save_plan_budget` | members | Plan, the time the budget was read, currency, amounts, texts | The budget of a plan | Only the owner; refused when it changed meanwhile; 60 an hour | OK |
| `set_plan_ride` | members | Plan, ride, whether links show it, or nothing to take it off | A ride on a plan | Only the owner; a new one only when it is to come and the owner may see it; at most 20 | OK |
| `shared_trip` | everybody | Secret of a read-only link | Title, dates, destinations, notes, stops, name of the owner; budget and rides the owner chose for links | Same kind of secret; no costs, links, people, emergency contact, how people settle, who drives or notes of rides; nothing when the plan is hidden or its owner blocked | OK |
| `note_story_writing` | members | Story, seconds, letters pasted | Keeps how an own story was written, for the administrator | `auth.uid()` wrote it and it is not public; a hint only, deleted when the story is published | OK |
| `similar_stories` | members | Title, place, a story to leave out | At most three stories on the same subject | Public ones and the caller's own; nothing of others that waits or is private; the id of an author only when the caller may see the profile | OK |
| `accept_answer`, `vote_answer` | members | Question, answer | Marks the answer | Only who asked, never one's own answer; one vote per member, none from an account of today | OK |
| `save_question`, `save_answer`, `save_question_comment`, `delete_question_post` | members | Texts, ids | Writes, changes or deletes own posts | `auth.uid()`; limits per hour and day, links, repeated texts; not between members who blocked each other | OK |
| `delete_my_account` | members | – | Deletes the caller | `auth.uid()`; no open rental | OK |
| `delete_push_subscription` | members | Browser address | Removes it | Belongs to the caller | OK |
| `drives_ride` | members | Ride | Yes/no about the caller | `auth.uid()` | OK |
| `export_my_data` | members | – | Copy of the data of the caller | `auth.uid()` | **Changed** (#32): the whole history of own rentals, the other person only as "other" |
| `get_applicant_contacts` | members | Job | E-mails of applicants | Caller wrote the job | **Fixed**: withdrawn applications no longer give the e-mail |
| `get_my_profile` | members | – | Whole own profile | `auth.uid()` | OK |
| `get_public_profiles` | members | How many | Visible members, without e-mail | Signed in; visible. Members who blocked the caller are listed too | OK |
| `is_admin` | members | A member id | Yes/no | Only about the caller, otherwise false | OK |
| `leave_travel_plan` | members | Plan | Removes the caller | `auth.uid()` | OK |
| `mark_messages_read` | members | Conversation, member id | Marks as read | The id must be the caller, in the conversation | OK |
| `mark_offer_read_by_buyer` | members | Offer, member id | Marks as read | The id must be the caller, who is the buyer | OK |
| `mark_offer_read_by_seller` | members | Offer, member id | Marks as read | The id must be the caller, who is the seller | OK |
| `match_employers` | members | Name, country | Names of existing employers | Signed in; employers with an approved review or one by the caller | OK |
| `moderate_employer_review` | members | Review, version seen, decision | Publishes or refuses | Caller is an administrator | OK |
| `my_blocked_members` | members | – | Whom the caller blocked | `auth.uid()` | OK |
| `people_nearby` | members | Town, dates | Visible members there at that time | Signed in, both sides opted in, not blocked | OK |
| `remove_job` | members | Job | Deletes it, or closes it when somebody applied | Caller wrote it or is an administrator | OK |
| `request_rental` | members | Listing, days, terms seen, message | Makes a request | Signed in, not the owner, not blocked, limited per day | OK |
| `reserve_rental_photo` | members | Rental, stage | Name for one photo | Owner or borrower, stage fits the state, ten per side | **New** (#33) |
| `ride_people` | members | Rides | Name and picture of the driver, and of those who asked | The ride is visible to the caller; those who asked only for the driver | OK |
| `stay_host` | members | Places to stay | Name and picture of whoever offers a place | The offer is visible to the caller | OK |
| `spot_author` | members | Id of a place outside | Name and picture of whoever added it | The place is visible to the caller | OK |
| `ride_visible` | members | Ride, driver, date | Yes/no | Open ride, not blocked | OK |
| `save_employer_review` | members | Review | Saves own review as waiting | `auth.uid()`; changes go back to moderation | OK |
| `save_push_subscription` | members | Browser address | Saves it | Does not belong to somebody else | Fixed in #28 |
| `save_push_token` | members | Token of the app, android or ios | Saves it | Does not belong to somebody else | OK |
| `search_users` | members | Text | Visible members, without e-mail | Signed in; visible. Members who blocked the caller are found too | OK |
| `set_rental_handover` | members | Rental, note | Saves the place of handover | Caller owns the thing | OK |
| `set_rental_offer` | members | Listing, terms | Offers or withdraws | Caller owns the thing | **Fixed** (#34): only currencies the site knows |
| `withdraw_ride_request` | members | Request | Withdraws | Caller made it | OK |

## What was found

1. **Names of hidden members** (medium). `get_user_profile` and
   `get_user_rating` answered for members who hide from the community. Since #28
   only whoever deals with them gets an answer. The first version of that rule
   could be met by starting an empty conversation or a plan with the hidden
   member; now only what the hidden member did counts: a message, a listing, a
   job, a ride, a rental, a plan of theirs, or a request they made.
   What remains: whoever makes an offer or a request for something a hidden
   member published gets to know their name. That is needed to deal with them.
2. **Push address** (medium). A second account in the same browser could take
   over the address of the first. Fixed in #28.
3. **Number of invited friends** of hidden and deleted members (low). Fixed.
4. **E-mail after a withdrawn application** (low). Fixed.
5. **"Already subscribed"** (low). `subscribe_newsletter` told anybody who
   entered an address whether it gets the weekly e-mail. Fixed in
   `20261226500000_newsletter_same_answer.sql`: the answer is the same for every
   address, except for the member it belongs to.
6. **`search_path` without `pg_temp`** (hardening). Members cannot create
   temporary tables over the API, so it could not be used. Fixed.

## Not callable from outside

Parts of the administration. They do not ask who is calling: nobody has `execute`
on them, and each function that calls them asks first (`private.require_admin()`,
`is_admin(auth.uid())`) or is the daily job. Whoever grants one of them to a role of
the API opens the administration to that role. Read on 26 December 2026 in a database
built from the repository; all are in order.

| Function | What it does | Called by |
| --- | --- | --- |
| `private.log_ad` | Writes a step with an advert into the log, the name of the advertiser only when it was public | `admin_save_ad`, `admin_set_ad` |
| `private.log_faq` | Writes a step with an added question into the log, the words only when it was public | `admin_save_faq`, `admin_set_faq`, `admin_move_faq` |
| `private.require_admin` | The check itself: refuses unless `is_admin(auth.uid())` | Everything in `/admin` |
| `private.second_step_done` | Whether the session passed the second step, or the caller has none | `is_admin` |
| `private.site_content` | Lists all things of one kind with their state, hidden ones too | `admin_content`, `admin_member`, `admin_overview`, `decide_report` and the two below |
| `private.hide_item`, `private.restore_item` | Takes a thing off the site and returns it, with a log entry and a message | `admin_hide`, `admin_restore`, `decide_report`, `admin_block_member`, `private.lift_block` |
| `private.waiting_posts` | Lists stories, articles and tips nobody approved yet, without those of blocked members | `admin_overview`, `admin_waiting_posts`, `admin_decide_post` |
| `private.story_waits`, `private.tip_waits` | Triggers: what a member publishes or changes waits for approval | Writes to `travel_logs` and `question_answers` |
| `private.check_story` | Trigger: refuses a story that is empty, repeated, mostly links or a copy, and too many of them | Writes to `travel_logs` |
| `private.check_story_photos` | Trigger: a story sent for approval shows only stored photos of its author | Writes to `travel_logs` |
| `private.check_stay_photos` | Trigger: an offer of a place to stay shows only stored photos of its owner | Writes to `stay_offers` |
| `private.photo_is_shown` | Whether a story of the caller that waits or is public shows this file. Members may run it, because the policy `shown_photo_add` asks it | Uploads |
| `private.log_import` | Trigger: an administrator who deletes or takes a record of an import is in the log | Writes to `imported_jobs` |
| `private.same_story` | Finds a public or own story with nearly the same text | `private.check_story` |
| `private.keep_story_texts` | Trigger: keeps the samples that texts are compared by | Writes to `travel_logs` |
| `private.check_member_links` | Trigger: a link of a member leads to the service it names | Writes to `users` |
| `private.one_thumb` | Trigger: one thumb for each member, only for a public story of somebody else | Writes to `travel_log_reactions` |
| `private.tell_admins_about_post` | Trigger: one unread notification for each administrator | The same two tables |
| `private.forget_in_time` | Deletes what the privacy policy promises to delete | `run_admin_schedule` |
| `private.lift_block` | Ends a block and returns what it hid | `admin_unblock_member`, `run_admin_schedule` |
| `private.act_as_site` | Clears the member from the transaction, so that guards let the site act | The functions above, after their check |
| `private.log_admin` | Writes one line into the log | The functions above, `private.keep_block`, `private.log_decision` |
| `private.queue_photos` | Marks files for deletion, only in folders of the given owners, or uploaded by them to `stays` | `admin_remove_photos`, `admin_clean_profile` |
| `private.address_mark` | Keyed hash of an e-mail address | `private.keep_block`, `private.remember_block`, `private.lift_block` |

For the server (service role) or for other functions only:
`tell_admins_about_seo`, `private.check_rental`, `private.keep_pin_in_country`, `private.match_preview`, `private.stay_is_shown`, `private.keep_vin_private`, `private.may_post`, `private.new_account`, `private.said_before`, `private.as_day`, `private.link_of`, `private.lock_plan`, `private.plan_change`, `private.take_itinerary`, `private.tell_plan_member`, `private.may_alert`, `private.export_more`, `private.export_rest`, `private.export_my_data_base`, `private.finished_deal`, `private.report_target`, `private.sees_member`, `private.take_down`, `private.deals_with`, `private.decline_waiting`, `private.drop_rental`, `private.free_rest`, `private.log_rental`, `private.member_can_deal`, `private.tell_about_rental`, `claim_newsletter_confirmation`, `claim_notifications`, `count_write`, `handle_new_user`, `import_job`, `listing_params`, `listing_watch_matches`, `members_blocked`, `notify_member`, `remind_expiring_jobs`, `report_jobs_to_watches`, `run_rental_schedule`, `settle_invites`, `stop_notification_emails`.

Used by policies, so the API roles may run them, but the schema `private` is not
part of the API; they return the ids of the plans of the caller:
`private.my_plans`, `private.owned_plans`. `private.stay_open` says whether the caller may
see an offer of a place to stay, `private.spot_open` a place outside. `private.open_portfolios` lists the
profiles whose members allowed search engines. `private.post_details` gives the views
of questions the name of an author whose profile the caller may see.

Triggers, which cannot be called at all:
`private.refuse_blocked_account`, `private.guard_stay_offers`, `private.guard_outdoor_spots`, `private.blocked_keep_profile`, `private.keep_hidden`, `private.keep_job_hidden`, `private.keep_an_admin`, `private.tell_reporter`, `private.touch_plan_links`, `private.log_decision`, `private.clean_rental_offer`, `private.check_experience`, `private.count_answers`, `private.count_votes`, `private.questions_of_deleted_member`, `private.log_plan_change`, `private.split_new_plan`, `private.forget_old_reports`, `private.forget_member_name`, `private.forget_ride_alerts`, `private.report_ride_to_watches`, `private.forget_stay_alerts`, `private.report_stay_to_watches`, `private.guard_rental_periods`, `private.rentals_after_listing_change`, `private.rentals_before_listing_change`, `private.rentals_of_deleted_member`, `applications_need_open_job`, `apply_listing_transfer`, `close_offers_of_deleted_listing`, `conversation_follows_messages`, `count_ride_seats`, `employer_without_reviews_goes`, `forget_listing_alerts`, `forget_old_writes`, `forget_writes_of_member`, `guard_applications_write`, `guard_conversations_write`, `guard_listing_offers_write`, `guard_listing_transfers_write`, `guard_listings_write`, `guard_member_stays`, `guard_messages_write`, `guard_reviews_write`, `guard_ride_requests`, `guard_rides`, `guard_travel_plan_participants`, `guard_users_write`, `jobs_keep_applications`, `jobs_stay_closed`, `limit_contact_submissions`, `limit_listing_watches`, `limit_writes`, `listings_keep_history`, `mark_import_removed`, `notify_application`, `notify_message`, `notify_offer_change`, `notify_ride_cancelled`, `notify_ride_request`, `notify_transfer_change`, `refuse_blocked_contact`, `remember_current_listings`, `report_listing_to_watches`, `tell_admins_about_review`, `users_follow_account`.
