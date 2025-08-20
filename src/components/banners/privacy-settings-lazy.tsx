import { lazy, Suspense } from "react";
import { Modal } from "../ui";

// Lazy load the privacy settings component
const PrivacySettingsComponent = lazy(() => import("./privacy-settings"));

interface PrivacySettingsProps {
	isOpen: boolean;
	onClose: () => void;
	className?: string;
}

// Loading skeleton for privacy settings
const PrivacySettingsSkeleton = () => (
	<div className="space-y-6 animate-pulse">
		{/* Header */}
		<div>
			<div className="h-6 bg-gray-200 rounded w-1/3 mb-2"></div>
			<div className="h-4 bg-gray-200 rounded w-2/3"></div>
		</div>

		{/* Settings sections */}
		{[1, 2, 3, 4].map((i) => (
			<div key={i} className="space-y-4">
				<div className="h-5 bg-gray-200 rounded w-1/4"></div>
				<div className="space-y-3">
					{[1, 2, 3].map((j) => (
						<div key={j} className="flex items-center justify-between">
							<div className="h-4 bg-gray-200 rounded w-1/2"></div>
							<div className="h-6 w-11 bg-gray-200 rounded-full"></div>
						</div>
					))}
				</div>
			</div>
		))}

		{/* Action buttons */}
		<div className="flex gap-3">
			<div className="h-10 bg-gray-200 rounded w-24"></div>
			<div className="h-10 bg-gray-200 rounded w-20"></div>
		</div>
	</div>
);

// Lazy wrapper component
const PrivacySettingsLazy: React.FC<PrivacySettingsProps> = ({
	isOpen,
	onClose,
	className,
}) => {
	return (
		<Modal open={isOpen} onClose={onClose} title="Privacy Settings">
			<Suspense fallback={<PrivacySettingsSkeleton />}>
				<PrivacySettingsComponent
					isOpen={isOpen}
					onClose={onClose}
					className={className}
				/>
			</Suspense>
		</Modal>
	);
};

export default PrivacySettingsLazy;
