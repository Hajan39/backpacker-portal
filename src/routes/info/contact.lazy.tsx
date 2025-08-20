import { createLazyFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// Lazy load the contact page component
const ContactPageComponent = lazy(
	() => import("../../components/pages/contact-page"),
);

// Loading skeleton for contact page
const ContactPageSkeleton = () => (
	<div className="container mx-auto px-4 py-8">
		<div className="animate-pulse">
			<div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
			<div className="h-4 bg-gray-200 rounded w-2/3 mb-4"></div>
			<div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
			<div className="grid md:grid-cols-2 gap-6">
				<div className="h-64 bg-gray-200 rounded"></div>
				<div className="h-64 bg-gray-200 rounded"></div>
			</div>
		</div>
	</div>
);

const ContactPageLazy: React.FC = () => {
	return (
		<Suspense fallback={<ContactPageSkeleton />}>
			<ContactPageComponent />
		</Suspense>
	);
};

export const Route = createLazyFileRoute("/info/contact")({
	component: ContactPageLazy,
});
