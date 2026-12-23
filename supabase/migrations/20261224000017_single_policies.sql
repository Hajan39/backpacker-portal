-- One rule per operation. Rules for the same operation are joined by OR, so
-- each copy is one more place where a mistake would open the table.
--
-- The "Service role" rules were always true. That role passes row security
-- anyway; for everybody else they would have been an open door.
do $$
declare
  rule record;
begin
  for rule in
    select * from (values
      ('applications', 'Users can create applications', 'Authenticated users can apply for jobs'),
      ('applications', 'Users can view own applications', 'Applicants can view their own applications'),
      ('applications', 'Job owners can view applications', 'Job owners can view applications for their jobs'),
      ('applications', 'Applicants can update own applications', 'Applicants can update their own applications'),
      ('applications', 'Job owners can update applications', 'Job owners can update application status'),
      ('conversations', 'Users can update their own conversations', 'Users can update their conversations'),
      ('jobs', 'Authors can delete their jobs', 'jobs_delete_author_or_admin'),
      ('jobs', 'Job owners can delete their jobs', 'jobs_delete_author_or_admin'),
      ('jobs', 'Authenticated users can create jobs', 'jobs_insert_author'),
      ('jobs', 'Users can create jobs', 'jobs_insert_author'),
      ('jobs', 'Service role can insert jobs', 'jobs_insert_author'),
      ('jobs', 'Anyone can view all jobs', 'jobs_public_read'),
      ('jobs', 'Anyone can view jobs', 'jobs_public_read'),
      ('jobs', 'Service role can select jobs', 'jobs_public_read'),
      ('jobs', 'Authors can update their jobs', 'jobs_update_author_or_admin'),
      ('jobs', 'Job owners can update their jobs', 'jobs_update_author_or_admin'),
      ('listing_offers', 'Users can create offers', 'Authenticated users can create offers'),
      ('listing_offers', 'offers_insert_buyer', 'Authenticated users can create offers'),
      ('listing_offers', 'Buyers and sellers can view offers', 'offers_select_participant'),
      ('listing_offers', 'Buyers can view own offers', 'offers_select_participant'),
      ('listing_offers', 'Sellers can view offers on own listings', 'offers_select_participant'),
      ('listing_offers', 'Buyers and sellers can update offers', 'offers_update_participant'),
      ('listing_offers', 'Buyers can update own offers', 'offers_update_participant'),
      ('listing_offers', 'Sellers can update offer status', 'offers_update_participant'),
      ('listing_transfer_notifications', 'Users can view their notifications', 'transfer_notifications_select_own'),
      ('listing_transfer_notifications', 'Users can update their notifications', 'transfer_notifications_update_own'),
      ('listing_transfers', 'Buyers and sellers can view transfers', 'transfers_select_participant'),
      ('listing_transfers', 'Buyers and sellers can update transfers', 'transfers_update_participant'),
      ('messages', 'Participants can send messages', 'Users can create messages in their conversations'),
      ('imported_jobs', 'Service role can manage imported jobs', 'Admins can read imported jobs')
    ) as r (tbl, extra, kept)
  loop
    -- Without the rule that stays, the copy is the only one and is left alone.
    if exists (
      select 1 from pg_policies p
      where p.schemaname = 'public' and p.tablename = rule.tbl and p.policyname = rule.kept
    ) then
      execute format('drop policy if exists %I on public.%I', rule.extra, rule.tbl);
      execute format('alter policy %I on public.%I to %s', rule.kept, rule.tbl,
        case when rule.kept = 'jobs_public_read' then 'public' else 'authenticated' end);
    end if;
  end loop;
end;
$$;
