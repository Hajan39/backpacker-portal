-- Miscellaneous table policies
-- Covers: contact_submissions, user_settings, imported_jobs

-- =====================================================
-- CONTACT SUBMISSIONS
-- =====================================================

-- Anyone can create contact submissions (even unauthenticated)
CREATE POLICY "Anyone can create contact submissions" ON public.contact_submissions
  FOR INSERT WITH CHECK (true);

-- Users can view their own submissions
CREATE POLICY "Users can view own contact submissions" ON public.contact_submissions
  FOR SELECT USING (auth.uid() = user_id);

-- =====================================================
-- USER SETTINGS
-- =====================================================

-- Users can view their own settings
CREATE POLICY "Users can view own settings" ON public.user_settings
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create their own settings
CREATE POLICY "Users can create own settings" ON public.user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own settings
CREATE POLICY "Users can update own settings" ON public.user_settings
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- IMPORTED JOBS (admin only)
-- =====================================================

-- Only admins can manage imported jobs (using is_admin function)
CREATE POLICY "Admins can view imported jobs" ON public.imported_jobs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.is_admin(auth.uid())
      WHERE is_admin = true
    )
  );

CREATE POLICY "Admins can insert imported jobs" ON public.imported_jobs
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.is_admin(auth.uid())
      WHERE is_admin = true
    )
  );

CREATE POLICY "Admins can update imported jobs" ON public.imported_jobs
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.is_admin(auth.uid())
      WHERE is_admin = true
    )
  );

-- =====================================================
-- GDPR CONSENTS
-- =====================================================

-- Users can view their own consents
CREATE POLICY "Users can view own consents" ON public.gdpr_consents
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create their own consents
CREATE POLICY "Users can create own consents" ON public.gdpr_consents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own consents (revoke)
CREATE POLICY "Users can update own consents" ON public.gdpr_consents
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
