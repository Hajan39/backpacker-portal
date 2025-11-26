import { useAuth } from "@contexts/auth/auth-context";
import FeedbackForm from "@forms/feedback/feedback-form";
import { Button } from "@ui/button";
import { ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DarkHeroSection } from "@/components/common/dark-hero-section";
import type { Feedback } from "@/types/feedback";
import { canSubmitFeedback } from "@/utils/auth-utils";
import GuestRestrictionBanner from "../../components/common/guest-restriction-banner";
import FeedbackDetailModal from "../../components/feedback/feedback-detail-modal-lazy";
import FeedbackList from "../../components/feedback/feedback-list";
import { FeedbackPageSEO } from "../../components/seo/seo-wrapper";

type FeedbackPageProps = {
  className?: string;
};

const FeedbackPage: React.FC<FeedbackPageProps> = ({ className = "" }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [showForm, setShowForm] = useState(true);
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(
    null
  );

  // Check if user can submit feedback
  const canSubmit = canSubmitFeedback(currentUser);

  const handleSubmitSuccess = () => {
    // Form is reset by FeedbackForm component itself
    // Keep form visible for next submission
  };

  const handleFeedbackClick = (feedback: Feedback) => {
    setSelectedFeedback(feedback);
  };

  // Show restriction banner for unauthenticated users
  if (!canSubmit) {
    return (
      <FeedbackPageSEO>
        <div className="min-h-screen bg-white">
          {/* Hero Section */}
          <DarkHeroSection
            animatedIcons={[
              { Icon: MessageSquare, position: "top-10 left-10" },
            ]}
            description={t(
              "feedback.pageDescription",
              "Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions."
            )}
            title={t("feedback.pageTitle", "Feedback")}
          />

          <div className="mx-auto max-w-7xl px-4 py-8">
            <GuestRestrictionBanner
              actionType="both"
              message={t(
                "feedback.restriction.message",
                "To submit feedback and interact with the community, you must sign in or register."
              )}
              title={t(
                "feedback.restriction.title",
                "Feedback is only for registered users"
              )}
            />
          </div>
        </div>
      </FeedbackPageSEO>
    );
  }

  return (
    <FeedbackPageSEO>
      <div className={`min-h-screen bg-white ${className}`}>
        {/* Hero Section */}
        <DarkHeroSection
          animatedIcons={[{ Icon: MessageSquare, position: "top-10 left-10" }]}
          description={t(
            "feedback.pageDescription",
            "Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions."
          )}
          title={t("feedback.pageTitle", "Feedback")}
        />

        <div className="mx-auto max-w-7xl px-4 py-8">
          {/* Submit Form */}
          <div className="mb-8 rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="border-slate-200 border-b p-6 pb-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="mb-2 flex items-center gap-2">
                    <div className="flex h-5 w-5 items-center justify-center">
                      <MessageSquare className="h-5 w-5 text-amber-600" />
                    </div>
                    <h2 className="font-bold text-slate-800 text-xl">
                      {t("feedback.submitTitle", "Submit Feedback")}
                    </h2>
                  </div>
                  {showForm && (
                    <p className="text-slate-600 text-sm">
                      {t(
                        "feedback.submitDescription",
                        "Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions."
                      )}
                    </p>
                  )}
                </div>
                <Button
                  className="flex shrink-0 items-center gap-2"
                  onClick={() => setShowForm(!showForm)}
                  size="sm"
                  variant="ghost"
                >
                  {showForm ? (
                    <>
                      <ChevronUp className="h-4 w-4" />
                      {t("common.hide", "Hide")}
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" />
                      {t("feedback.submitNew", "Submit Feedback")}
                    </>
                  )}
                </Button>
              </div>
            </div>
            {showForm && (
              <div className="p-6">
                <FeedbackForm
                  onCancel={() => setShowForm(false)}
                  onSuccess={handleSubmitSuccess}
                />
              </div>
            )}
          </div>

          {/* Feedback List */}
          <FeedbackList onFeedbackClick={handleFeedbackClick} />

          {/* Feedback Detail Modal */}
          <FeedbackDetailModal
            feedback={selectedFeedback}
            onClose={() => setSelectedFeedback(null)}
          />
        </div>
      </div>
    </FeedbackPageSEO>
  );
};

export default FeedbackPage;
