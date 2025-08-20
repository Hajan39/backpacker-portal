import { lazy, Suspense } from "react";
import type { Feedback } from "../../types/feedback";
import { Modal } from "../ui";

// Lazy load the feedback detail modal
const FeedbackDetailModalComponent = lazy(
	() => import("./feedback-detail-modal"),
);

interface FeedbackDetailModalProps {
	feedback: Feedback | null;
	onClose: () => void;
}

// Loading skeleton for the modal content
const FeedbackDetailSkeleton = () => (
	<div className="space-y-4 animate-pulse">
		<div className="flex items-start gap-3">
			<div className="h-5 w-5 bg-gray-200 rounded"></div>
			<div className="flex-1">
				<div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
				<div className="flex gap-2">
					<div className="h-6 w-16 bg-gray-200 rounded"></div>
					<div className="h-6 w-20 bg-gray-200 rounded"></div>
					<div className="h-6 w-14 bg-gray-200 rounded"></div>
				</div>
			</div>
		</div>
		<div>
			<div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
			<div className="space-y-2">
				<div className="h-4 bg-gray-200 rounded w-full"></div>
				<div className="h-4 bg-gray-200 rounded w-4/5"></div>
				<div className="h-4 bg-gray-200 rounded w-3/5"></div>
			</div>
		</div>
	</div>
);

// Lazy wrapper component
const FeedbackDetailModalLazy: React.FC<FeedbackDetailModalProps> = ({
	feedback,
	onClose,
}) => {
	if (!feedback) return null;

	return (
		<Modal open={!!feedback} onClose={onClose} title="Loading...">
			<Suspense fallback={<FeedbackDetailSkeleton />}>
				<FeedbackDetailModalComponent feedback={feedback} onClose={onClose} />
			</Suspense>
		</Modal>
	);
};

export default FeedbackDetailModalLazy;
