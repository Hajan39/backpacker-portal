import { Bug, MessageSquare, Settings, Star } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import type { Feedback } from "../../types/feedback";
import { Modal } from "../ui";

interface FeedbackDetailModalProps {
	feedback: Feedback | null;
	onClose: () => void;
}

const FeedbackDetailModal: React.FC<FeedbackDetailModalProps> = ({
	feedback,
	onClose,
}) => {
	const { t } = useTranslation();

	if (!feedback) return null;

	const getTypeIcon = (type: string) => {
		switch (type) {
			case "bug":
				return <Bug className="h-5 w-5 text-red-500" />;
			case "feature":
				return <Star className="h-5 w-5 text-yellow-500" />;
			case "improvement":
				return <Settings className="h-5 w-5 text-blue-500" />;
			case "question":
				return <MessageSquare className="h-5 w-5 text-green-500" />;
			default:
				return <Settings className="h-5 w-5 text-gray-500" />;
		}
	};

	const getTypeLabel = (type: string) => {
		switch (type) {
			case "bug":
				return t("feedback.types.bug", "Bug Report");
			case "feature":
				return t("feedback.types.feature", "Feature Request");
			case "improvement":
				return t("feedback.types.improvement", "Improvement");
			case "question":
				return t("feedback.types.question", "Question");
			default:
				return t("feedback.types.other", "Other");
		}
	};

	const getCategoryLabel = (category: string) => {
		switch (category) {
			case "ui-ux":
				return t("feedback.categories.ui-ux", "UI/UX");
			case "performance":
				return t("feedback.categories.performance", "Performance");
			case "functionality":
				return t("feedback.categories.functionality", "Functionality");
			case "mobile":
				return t("feedback.categories.mobile", "Mobile");
			case "accessibility":
				return t("feedback.categories.accessibility", "Accessibility");
			case "internationalization":
				return t(
					"feedback.categories.internationalization",
					"Internationalization",
				);
			case "security":
				return t("feedback.categories.security", "Security");
			case "documentation":
				return t("feedback.categories.documentation", "Documentation");
			default:
				return t("feedback.categories.other", "Other");
		}
	};

	const getPriorityLabel = (priority: string) => {
		switch (priority) {
			case "low":
				return t("feedback.priorities.low", "Low");
			case "medium":
				return t("feedback.priorities.medium", "Medium");
			case "high":
				return t("feedback.priorities.high", "High");
			case "critical":
				return t("feedback.priorities.critical", "Critical");
			default:
				return priority;
		}
	};

	const getPriorityColor = (priority: string) => {
		switch (priority) {
			case "low":
				return "bg-green-100 text-green-800";
			case "medium":
				return "bg-yellow-100 text-yellow-800";
			case "high":
				return "bg-orange-100 text-orange-800";
			case "critical":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusLabel = (status: string) => {
		switch (status) {
			case "submitted":
				return t("feedback.status.submitted", "Submitted");
			case "under_review":
				return t("feedback.status.under_review", "Under Review");
			case "in_progress":
				return t("feedback.status.in_progress", "In Progress");
			case "completed":
				return t("feedback.status.completed", "Completed");
			case "rejected":
				return t("feedback.status.rejected", "Rejected");
			default:
				return status;
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "submitted":
				return "bg-blue-100 text-blue-800";
			case "under_review":
				return "bg-yellow-100 text-yellow-800";
			case "in_progress":
				return "bg-orange-100 text-orange-800";
			case "completed":
				return "bg-green-100 text-green-800";
			case "rejected":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	return (
		<Modal
			open={!!feedback}
			onClose={onClose}
			title={t("feedback.details", "Feedback Details")}
		>
			<div className="space-y-4">
				{/* Header */}
				<div className="flex items-start gap-3">
					{getTypeIcon(feedback.type)}
					<div className="flex-1">
						<h3 className="text-lg font-semibold text-primary-800">
							{feedback.title}
						</h3>
						<div className="flex flex-wrap gap-2 mt-2">
							<span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
								{getTypeLabel(feedback.type)}
							</span>
							<span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
								{getCategoryLabel(feedback.category)}
							</span>
							<span
								className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(feedback.priority)}`}
							>
								{getPriorityLabel(feedback.priority)}
							</span>
							<span
								className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(feedback.status)}`}
							>
								{getStatusLabel(feedback.status)}
							</span>
						</div>
					</div>
				</div>

				{/* Description */}
				<div>
					<h4 className="font-medium text-primary-800 mb-2">
						{t("feedback.description", "Description")}
					</h4>
					<p className="text-primary-700 whitespace-pre-wrap">
						{feedback.description}
					</p>
				</div>

				{/* Tags */}
				{feedback.tags && feedback.tags.length > 0 && (
					<div>
						<h4 className="font-medium text-primary-800 mb-2">
							{t("feedback.tags", "Tags")}
						</h4>
						<div className="flex flex-wrap gap-2">
							{feedback.tags.map((tag) => (
								<span
									key={tag}
									className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
								>
									{tag}
								</span>
							))}
						</div>
					</div>
				)}

				{/* Stats */}
				<div className="flex items-center gap-6 text-sm text-gray-500 pt-4 border-t border-gray-200">
					<div className="flex items-center gap-1">
						<span>👍 {feedback.upvotes}</span>
					</div>
					<div className="flex items-center gap-1">
						<span>👎 {feedback.downvotes}</span>
					</div>
					<div className="flex items-center gap-1">
						<span>💬 {feedback.comments?.length || 0}</span>
					</div>
					<div>
						{t("feedback.submittedBy", "Submitted by")}{" "}
						{feedback.userName || t("feedback.anonymous", "Anonymous")}
					</div>
				</div>
			</div>
		</Modal>
	);
};

export default FeedbackDetailModal;
