-- When the buyer of a promotion got the confirmation of the order by e-mail. The law
-- asks for it, and the e-mail must go once, however often Stripe tells us of the payment.
-- Rights stay as they are: only the server writes orders.
alter table public.boost_orders add column confirmation_sent_at timestamptz;
