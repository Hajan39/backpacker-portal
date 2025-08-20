import { lazy, Suspense } from "react";

// Lazy load virtual components
const VirtualListComponent = lazy(() => import("./virtual-list"));
const VirtualGridComponent = lazy(() => import("./virtual-grid"));

// Loading skeletons
const VirtualListSkeleton = () => (
	<div className="space-y-2 animate-pulse">
		{Array.from({ length: 10 }).map((_, i) => (
			<div key={i} className="h-16 bg-gray-200 rounded"></div>
		))}
	</div>
);

const VirtualGridSkeleton = () => (
	<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
		{Array.from({ length: 12 }).map((_, i) => (
			<div key={i} className="h-48 bg-gray-200 rounded"></div>
		))}
	</div>
);

// Lazy wrapper components
export const VirtualListLazy = (props: any) => {
	return (
		<Suspense fallback={<VirtualListSkeleton />}>
			<VirtualListComponent {...props} />
		</Suspense>
	);
};

export const VirtualGridLazy = (props: any) => {
	return (
		<Suspense fallback={<VirtualGridSkeleton />}>
			<VirtualGridComponent {...props} />
		</Suspense>
	);
};
