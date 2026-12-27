-- Takes down the one advert written to try the form ("Test", no real text).
-- The owner asked for it. This is what the button for deleting does: the row
-- stays with the status "deleted" and nobody sees it any more.
update public.listings
set status = 'deleted'
where id = 'aecb1f88-4097-481a-b896-42f6185cebbf'
  and title = 'Test'
  and status <> 'deleted';
