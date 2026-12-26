import { lazy, Suspense } from "react";
import type { Feedback } from "@/types/feedback";

// Lazy load the feedback detail modal
const FeedbackDetailModalComponent = lazy(
  () => import("./feedback-detail-modal")
);

type FeedbackDetailModalProps = {
  feedback: Feedback | null;
  onClose: () => void;
};

// Lazy wrapper component
const FeedbackDetailModalLazy: React.FC<FeedbackDetailModalProps> = ({
  feedback,
  onClose,
}) => {
  if (!feedback) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <FeedbackDetailModalComponent feedback={feedback} onClose={onClose} />
    </Suspense>
  );
};

export default FeedbackDetailModalLazy;
