import { createLazyFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// Lazy load the help page component
const HelpPageComponent = lazy(
	() => import("../../components/pages/help-page"),
);

// Loading skeleton for help page
const HelpPageSkeleton = () => (
	<div className="container mx-auto px-4 py-8">
		<div className="animate-pulse">
			<div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
			<div className="h-4 bg-gray-200 rounded w-2/3 mb-4"></div>
			<div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
			<div className="space-y-4">
				{Array.from({ length: 6 }).map((_, i) => (
					<div key={i} className="h-16 bg-gray-200 rounded"></div>
				))}
			</div>
		</div>
	</div>
);

const HelpPageLazy: React.FC = () => {
	return (
		<Suspense fallback={<HelpPageSkeleton />}>
			<HelpPageComponent />
		</Suspense>
	);
};

export const Route = createLazyFileRoute("/info/help")({
	component: HelpPageLazy,
});
