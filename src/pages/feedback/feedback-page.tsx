import { useAuth } from "@contexts/auth/auth-context";
import FeedbackForm from "@forms/feedback/feedback-form";
import { Button } from "@ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ui/card";
import { ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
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
        <div className={`mx-auto max-w-7xl px-4 py-8 ${className}`}>
          <div className="mb-8 text-center">
            <h1 className="mb-4 font-bold text-3xl text-gray-900">
              {t("feedback.pageTitle", "Community Feedback")}
            </h1>
            <p className="mx-auto max-w-3xl text-gray-600 text-lg">
              {t(
                "feedback.pageDescription",
                "Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions. Your feedback drives our development priorities."
              )}
            </p>
          </div>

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
      </FeedbackPageSEO>
    );
  }

  return (
    <FeedbackPageSEO>
      <div className={`mx-auto max-w-7xl px-4 py-8 ${className}`}>
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="mb-4 font-bold text-3xl text-gray-900">
            {t("feedback.pageTitle", "Community Feedback")}
          </h1>
          <p className="mx-auto max-w-3xl text-gray-600 text-lg">
            {t(
              "feedback.pageDescription",
              "Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions. Your feedback drives our development priorities."
            )}
          </p>
        </div>

        {/* Submit Form - Directly on page */}
        <Card className="mb-8">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="mb-2 flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  <CardTitle>
                    {t("feedback.submitTitle", "Submit Feedback")}
                  </CardTitle>
                </div>
                {showForm && (
                  <CardDescription>
                    {t(
                      "feedback.submitDescription",
                      "Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions."
                    )}
                  </CardDescription>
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
          </CardHeader>
          {showForm && (
            <CardContent>
              <FeedbackForm
                onCancel={() => setShowForm(false)}
                onSuccess={handleSubmitSuccess}
              />
            </CardContent>
          )}
        </Card>

        {/* Feedback List */}
        <FeedbackList onFeedbackClick={handleFeedbackClick} />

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
