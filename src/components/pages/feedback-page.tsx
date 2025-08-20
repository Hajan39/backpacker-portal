import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/auth/auth-context";
import { canSubmitFeedback } from "../../utils/auth-utils";
import GuestRestrictionBanner from "../common/guest-restriction-banner";
import { useToast } from "../../contexts/toast/toast-context";
import type { Feedback } from "../../types/feedback";
import FeedbackDetailModal from "../feedback/feedback-detail-modal-lazy";
import FeedbackList from "../feedback/feedback-list";
import FeedbackForm from "../forms/feedback/feedback-form";
import { Button, Modal } from "../ui";

interface FeedbackPageProps {
	className?: string;
}

const FeedbackPage: React.FC<FeedbackPageProps> = ({ className = "" }) => {
	const { t } = useTranslation();
	const { currentUser } = useAuth();
	const { showSuccess } = useToast();
	const [showForm, setShowForm] = useState(false);
	const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(
		null,
	);

	// Check if user can submit feedback
	const canSubmit = canSubmitFeedback(currentUser);

	const handleSubmitSuccess = () => {
		setShowForm(false);
		showSuccess(
			t("feedback.form.submit", "Submit Feedback"),
			t(
				"feedback.successMessage",
				"Thank you for helping improve BackpackerPortal!",
			),
		);
	};

	const handleFeedbackClick = (feedback: Feedback) => {
		setSelectedFeedback(feedback);
	};

	// Show restriction banner for unauthenticated users
	if (!canSubmit) {
		return (
			<div className={`max-w-7xl mx-auto px-4 py-8 ${className}`}>
				<div className="text-center mb-8">
					<h1 className="text-3xl font-bold text-gray-900 mb-4">
						{t("feedback.pageTitle", "Community Feedback")}
					</h1>
					<p className="text-lg text-gray-600 max-w-3xl mx-auto">
						{t(
							"feedback.pageDescription",
							"Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions. Your feedback drives our development priorities.",
						)}
					</p>
				</div>
				
				<GuestRestrictionBanner
					title={t("feedback.restriction.title", "Feedback je pouze pro přihlášené uživatele")}
					message={t(
						"feedback.restriction.message",
						"Pro odeslání feedbacku a interakci s komunitou se musíte přihlásit nebo zaregistrovat."
					)}
					actionType="both"
				/>
			</div>
		);
	}

	return (
		<div className={`max-w-7xl mx-auto px-4 py-8 ${className}`}>
			{/* Header */}
			<div className="text-center mb-8">
				<h1 className="text-3xl font-bold text-gray-900 mb-4">
					{t("feedback.pageTitle", "Community Feedback")}
				</h1>
				<p className="text-lg text-gray-600 max-w-3xl mx-auto">
					{t(
						"feedback.pageDescription",
						"Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions. Your feedback drives our development priorities.",
					)}
				</p>
			</div>

			{/* CTA Section */}
			<div className="bg-gradient-to-r from-primary-50 to-blue-50 rounded-xl p-6 mb-8">
				<div className="text-center">
					<h2 className="text-xl font-semibold text-gray-900 mb-2">
						{t("feedback.ctaTitle", "Have an idea or found a bug?")}
					</h2>
					<p className="text-gray-600 mb-4">
						{t(
							"feedback.ctaDescription",
							"Share your feedback with the community and help us make BackpackerPortal better for everyone.",
						)}
					</p>
					<Button onClick={() => setShowForm(true)} size="lg">
						{t("feedback.submitNew", "Submit Feedback")}
					</Button>
				</div>
			</div>

			{/* Feedback List */}
			<FeedbackList onFeedbackClick={handleFeedbackClick} />

			{/* Submit Form Modal */}
			<Modal
				open={showForm}
				onClose={() => setShowForm(false)}
				title={t("feedback.submitTitle", "Submit Feedback")}
			>
				<FeedbackForm
					onSuccess={handleSubmitSuccess}
					onCancel={() => setShowForm(false)}
				/>
			</Modal>

			{/* Feedback Detail Modal */}
			<FeedbackDetailModal
				feedback={selectedFeedback}
				onClose={() => setSelectedFeedback(null)}
			/>
		</div>
	);
};

export default FeedbackPage;
