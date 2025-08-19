import {
	ArrowLeft,
	MessageSquare,
	Plus,
	TrendingUp,
	Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/auth/auth-context";
import { useToast } from "../../contexts/toast/toast-context";
import type { Feedback } from "../../types/feedback";
import FeedbackList from "../feedback/feedback-list";
import FeedbackForm from "../forms/feedback/feedback-form";
import { Button, Modal } from "../ui";

const FeedbackPage: React.FC = () => {
	const { t } = useTranslation();
	const { currentUser } = useAuth();
	const { showInfo } = useToast();
	const [showForm, setShowForm] = useState(false);
	const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(
		null,
	);

	const handleNewFeedback = () => {
		if (!currentUser) {
			showInfo("Sign in required", "Please sign in to submit feedback");
			return;
		}
		setShowForm(true);
	};

	const handleFeedbackClick = (feedback: Feedback) => {
		setSelectedFeedback(feedback);
	};

	const handleFormSuccess = () => {
		setShowForm(false);
		// Refresh the list
		window.location.reload();
	};

	const handleFormCancel = () => {
		setShowForm(false);
	};

	const handleCloseDetail = () => {
		setSelectedFeedback(null);
	};

	return (
		<div className="min-h-screen bg-gray-50 py-8">
			<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
				{/* Header */}
				<div className="mb-8">
					<div className="flex items-center gap-4 mb-4">
						<Button
							onClick={() => window.history.back()}
							variant="outline"
							size="sm"
						>
							<ArrowLeft className="mr-2 h-4 w-4" />
							{t("common.back", "Back")}
						</Button>
						<h1 className="text-3xl font-bold text-gray-900">
							{t("feedback.pageTitle", "Community Feedback")}
						</h1>
					</div>
					<p className="text-lg text-gray-600 max-w-3xl">
						{t(
							"feedback.pageDescription",
							"Help us build the best travel platform for backpackers and digital nomads. Share your ideas, report bugs, ask questions, and vote on features that matter to you.",
						)}
					</p>
				</div>

				{/* Stats Overview */}
				<div className="grid gap-6 mb-8 md:grid-cols-3">
					<div className="rounded-lg border border-gray-200 bg-white p-6">
						<div className="flex items-center">
							<div className="flex-shrink-0">
								<MessageSquare className="h-8 w-8 text-primary-600" />
							</div>
							<div className="ml-4">
								<p className="text-sm font-medium text-gray-500">
									{t("feedback.totalFeedback", "Total Feedback")}
								</p>
								<p className="text-2xl font-bold text-gray-900">
									Community Driven
								</p>
							</div>
						</div>
					</div>

					<div className="rounded-lg border border-gray-200 bg-white p-6">
						<div className="flex items-center">
							<div className="flex-shrink-0">
								<TrendingUp className="h-8 w-8 text-green-600" />
							</div>
							<div className="ml-4">
								<p className="text-sm font-medium text-gray-500">
									{t("feedback.improvements", "Improvements")}
								</p>
								<p className="text-2xl font-bold text-gray-900">
									Always Evolving
								</p>
							</div>
						</div>
					</div>

					<div className="rounded-lg border border-gray-200 bg-white p-6">
						<div className="flex items-center">
							<div className="flex-shrink-0">
								<Users className="h-8 w-8 text-blue-600" />
							</div>
							<div className="ml-4">
								<p className="text-sm font-medium text-gray-500">
									{t("feedback.community", "Community")}
								</p>
								<p className="text-2xl font-bold text-gray-900">Your Voice</p>
							</div>
						</div>
					</div>
				</div>

				{/* Main Content */}
				<div className="bg-white rounded-lg shadow">
					{showForm ? (
						<div className="p-6">
							<FeedbackForm
								onSuccess={handleFormSuccess}
								onCancel={handleFormCancel}
							/>
						</div>
					) : (
						<div className="p-6">
							<FeedbackList
								onFeedbackClick={handleFeedbackClick}
								onNewFeedback={handleNewFeedback}
							/>
						</div>
					)}
				</div>

				{/* Feedback Detail Modal */}
				{selectedFeedback && (
					<Modal
						isOpen={!!selectedFeedback}
						onClose={handleCloseDetail}
						title={selectedFeedback.title}
						size="lg"
					>
						<div className="space-y-4">
							<div className="flex items-center gap-3">
								<span
									className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
										selectedFeedback.type === "bug"
											? "bg-red-100 text-red-800"
											: selectedFeedback.type === "feature"
												? "bg-blue-100 text-blue-800"
												: selectedFeedback.type === "improvement"
													? "bg-green-100 text-green-800"
													: "bg-gray-100 text-gray-800"
									}`}
								>
									{selectedFeedback.type}
								</span>
								<span
									className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
										selectedFeedback.priority === "critical"
											? "bg-red-100 text-red-800"
											: selectedFeedback.priority === "high"
												? "bg-orange-100 text-orange-800"
												: selectedFeedback.priority === "medium"
													? "bg-yellow-100 text-yellow-800"
													: "bg-green-100 text-green-800"
									}`}
								>
									{selectedFeedback.priority}
								</span>
							</div>

							<div>
								<h4 className="font-medium text-gray-900 mb-2">
									{t("feedback.description", "Description")}
								</h4>
								<p className="text-gray-600 whitespace-pre-wrap">
									{selectedFeedback.description}
								</p>
							</div>

							{selectedFeedback.tags && selectedFeedback.tags.length > 0 && (
								<div>
									<h4 className="font-medium text-gray-900 mb-2">
										{t("feedback.tags", "Tags")}
									</h4>
									<div className="flex flex-wrap gap-2">
										{selectedFeedback.tags.map((tag) => (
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

							<div className="border-t pt-4">
								<div className="flex items-center justify-between text-sm text-gray-500">
									<span>
										{t("feedback.submittedBy", "Submitted by")}{" "}
										{selectedFeedback.userName || selectedFeedback.userEmail}
									</span>
									<span>
										{new Date(selectedFeedback.createdAt).toLocaleDateString()}
									</span>
								</div>
							</div>
						</div>
					</Modal>
				)}
			</div>
		</div>
	);
};

export default FeedbackPage;
