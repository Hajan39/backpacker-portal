import { createLazyFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// Lazy load the privacy policy page component
const PrivacyPolicyPageComponent = lazy(
	() => import("../../components/pages/privacy-policy-page"),
);

// Loading skeleton for privacy policy page
const PrivacyPolicyPageSkeleton = () => (
	<div className="container mx-auto px-4 py-8">
		<div className="animate-pulse">
			<div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
			<div className="h-4 bg-gray-200 rounded w-2/3 mb-4"></div>
			<div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
			<div className="space-y-4">
				{Array.from({ length: 8 }).map((_, i) => (
					<div key={i} className="h-20 bg-gray-200 rounded"></div>
				))}
			</div>
		</div>
	</div>
);

const PrivacyPolicyPageLazy: React.FC = () => {
	return (
		<Suspense fallback={<PrivacyPolicyPageSkeleton />}>
			<PrivacyPolicyPageComponent />
		</Suspense>
	);
};

export const Route = createLazyFileRoute("/legal/privacy-policy")({
	component: PrivacyPolicyPageLazy,
});
