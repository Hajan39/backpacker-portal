import Modal from "@ui/modal";
import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import type { Feedback } from "@/types/feedback";

// Lazy load the feedback detail modal
const FeedbackDetailModalComponent = lazy(
  () => import("./feedback-detail-modal")
);

type FeedbackDetailModalProps = {
  feedback: Feedback | null;
  onClose: () => void;
};

// Loading skeleton for the modal content
const FeedbackDetailSkeleton = () => (
  <div className="animate-pulse space-y-4">
    <div className="flex items-start gap-3">
      <div className="h-5 w-5 rounded bg-muted-strong" />
      <div className="flex-1">
        <div className="mb-2 h-6 w-3/4 rounded bg-muted-strong" />
        <div className="flex gap-2">
          <div className="h-6 w-16 rounded bg-muted-strong" />
          <div className="h-6 w-20 rounded bg-muted-strong" />
          <div className="h-6 w-14 rounded bg-muted-strong" />
        </div>
      </div>
    </div>
    <div className="space-y-4">
      <div className="mb-2 h-4 w-20 rounded bg-muted-strong" />
      <div className="space-y-2">
        <div className="h-4 w-full rounded bg-muted-strong" />
        <div className="h-4 w-4/5 rounded bg-muted-strong" />
        <div className="h-4 w-3/5 rounded bg-muted-strong" />
      </div>
    </div>
  </div>
);

// Lazy wrapper component
const FeedbackDetailModalLazy: React.FC<FeedbackDetailModalProps> = ({
  feedback,
  onClose,
}) => {
  const { t } = useTranslation();

  if (!feedback) {
    return null;
  }

  return (
    <Modal
      onClose={onClose}
      open={!!feedback}
      title={t("common.loading", "Loading...")}
    >
      <Suspense fallback={<FeedbackDetailSkeleton />}>
        <FeedbackDetailModalComponent feedback={feedback} onClose={onClose} />
      </Suspense>
    </Modal>
  );
};

export default FeedbackDetailModalLazy;
