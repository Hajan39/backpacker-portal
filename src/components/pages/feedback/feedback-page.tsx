import { useAuth } from '@contexts/auth/auth-context';
import { useToast } from '@contexts/toast/toast-context';
import FeedbackForm from '@forms/feedback/feedback-form';
import { Button } from '@ui/button';
import Modal from '@ui/modal';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Feedback } from '@/types/feedback';
import { canSubmitFeedback } from '@/utils/auth-utils';
import GuestRestrictionBanner from '../../common/guest-restriction-banner';
import FeedbackDetailModal from '../../feedback/feedback-detail-modal-lazy';
import FeedbackList from '../../feedback/feedback-list';
import { FeedbackPageSEO } from '../../seo/seo-wrapper';

type FeedbackPageProps = {
  className?: string;
};

const FeedbackPage: React.FC<FeedbackPageProps> = ({ className = '' }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showSuccess } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(
    null
  );

  // Check if user can submit feedback
  const canSubmit = canSubmitFeedback(currentUser);

  const handleSubmitSuccess = () => {
    setShowForm(false);
    showSuccess(
      t('feedback.form.submit', 'Submit Feedback'),
      t(
        'feedback.successMessage',
        'Thank you for helping improve BackpackerPortal!'
      )
    );
  };

  const handleFeedbackClick = (feedback: Feedback) => {
    setSelectedFeedback(feedback);
  };

  // Show restriction banner for unauthenticated users
  if (!canSubmit) {
    return (
      <FeedbackPageSEO>
        <div className={`mx-auto max-w-7xl px-4 py-8 ${className}`}>
          <div className="mb-8 text-center">
            <h1 className="mb-4 font-bold text-3xl text-gray-900">
              {t('feedback.pageTitle', 'Community Feedback')}
            </h1>
            <p className="mx-auto max-w-3xl text-gray-600 text-lg">
              {t(
                'feedback.pageDescription',
                'Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions. Your feedback drives our development priorities.'
              )}
            </p>
          </div>

          <GuestRestrictionBanner
            actionType="both"
            message={t(
              'feedback.restriction.message',
              'To submit feedback and interact with the community, you must sign in or register.'
            )}
            title={t(
              'feedback.restriction.title',
              'Feedback is only for registered users'
            )}
          />
        </div>
      </FeedbackPageSEO>
    );
  }

  return (
    <FeedbackPageSEO>
      <div className={`mx-auto max-w-7xl px-4 py-8 ${className}`}>
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="mb-4 font-bold text-3xl text-gray-900">
            {t('feedback.pageTitle', 'Community Feedback')}
          </h1>
          <p className="mx-auto max-w-3xl text-gray-600 text-lg">
            {t(
              'feedback.pageDescription',
              'Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions. Your feedback drives our development priorities.'
            )}
          </p>
        </div>

        {/* CTA Section */}
        <div className="mb-8 rounded-xl bg-gradient-to-r from-primary-50 to-blue-50 p-6">
          <div className="text-center">
            <h2 className="mb-2 font-semibold text-gray-900 text-xl">
              {t('feedback.ctaTitle', 'Have an idea or found a bug?')}
            </h2>
            <p className="mb-4 text-gray-600">
              {t(
                'feedback.ctaDescription',
                'Share your feedback with the community and help us make BackpackerPortal better for everyone.'
              )}
            </p>
            <Button onClick={() => setShowForm(true)} size="lg">
              {t('feedback.submitNew', 'Submit Feedback')}
            </Button>
          </div>
        </div>

        {/* Feedback List */}
        <FeedbackList onFeedbackClick={handleFeedbackClick} />

        {/* Submit Form Modal */}
        <Modal
          onClose={() => setShowForm(false)}
          open={showForm}
          size="lg"
          title={t('feedback.submitTitle', 'Submit Feedback')}
        >
          <FeedbackForm
            onCancel={() => setShowForm(false)}
            onSuccess={handleSubmitSuccess}
          />
        </Modal>

        {/* Feedback Detail Modal */}
        <FeedbackDetailModal
          feedback={selectedFeedback}
          onClose={() => setSelectedFeedback(null)}
        />
      </div>
    </FeedbackPageSEO>
  );
};

export default FeedbackPage;
