import { createLazyFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// Lazy load the about page component
const AboutPageComponent = lazy(
	() => import("../../components/pages/about-page"),
);

// Loading skeleton for about page
const AboutPageSkeleton = () => (
	<div className="container mx-auto px-4 py-8">
		<div className="animate-pulse">
			<div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
			<div className="h-4 bg-gray-200 rounded w-2/3 mb-4"></div>
			<div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
			<div className="grid md:grid-cols-2 gap-6">
				{Array.from({ length: 4 }).map((_, i) => (
					<div key={i} className="h-32 bg-gray-200 rounded"></div>
				))}
			</div>
		</div>
	</div>
);

const AboutPageLazy: React.FC = () => {
	return (
		<Suspense fallback={<AboutPageSkeleton />}>
			<AboutPageComponent />
		</Suspense>
	);
};

export const Route = createLazyFileRoute("/info/about")({
	component: AboutPageLazy,
});
