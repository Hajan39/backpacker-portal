-- Enable Row Level Security on all tables
-- This ensures that users can only access data they are authorized to see
-- Updated to match current Supabase schema (2026-03)

-- Core tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_transfer_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_vehicle_details ENABLE ROW LEVEL SECURITY;

-- Messaging
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

-- Travel
ALTER TABLE public.travel_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_plans ENABLE ROW LEVEL SECURITY;

-- Feedback & Reviews
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Settings & GDPR
ALTER TABLE public.privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gdpr_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imported_jobs ENABLE ROW LEVEL SECURITY;

-- Groups (not fully implemented yet)
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
