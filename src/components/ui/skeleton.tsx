import type { ReactNode } from "react";

interface SkeletonProps {
	className?: string;
	children?: ReactNode;
}

const Skeleton: React.FC<SkeletonProps> = ({ className = "", children }) => {
	return (
		<div
			className={`animate-pulse bg-primary-100 rounded ${className}`}
			aria-label="Loading..."
		>
			{children}
		</div>
	);
};

export const SkeletonText: React.FC<{ lines?: number; className?: string }> = ({
	lines = 1,
	className = "",
}) => {
	return (
		<div className={`space-y-2 ${className}`}>
			{Array.from({ length: lines }).map((_, index) => (
				<Skeleton
					key={index}
					className={`h-4 ${index === lines - 1 ? "w-3/4" : "w-full"}`}
				/>
			))}
		</div>
	);
};

export const SkeletonImage: React.FC<{ className?: string }> = ({
	className = "",
}) => {
	return <Skeleton className={`aspect-video ${className}`} />;
};

export const SkeletonCard: React.FC<{ className?: string }> = ({
	className = "",
}) => {
	return (
		<div className={`p-4 space-y-3 ${className}`}>
			<SkeletonImage />
			<SkeletonText lines={2} />
			<div className="flex space-x-2">
				<Skeleton className="h-6 w-16" />
				<Skeleton className="h-6 w-20" />
			</div>
		</div>
	);
};

export const SkeletonAvatar: React.FC<{
	size?: "sm" | "md" | "lg";
	className?: string;
}> = ({ size = "md", className = "" }) => {
	const sizeClasses = {
		sm: "w-8 h-8",
		md: "w-12 h-12",
		lg: "w-16 h-16",
	};

	return (
		<Skeleton className={`rounded-full ${sizeClasses[size]} ${className}`} />
	);
};

export const SkeletonButton: React.FC<{ className?: string }> = ({
	className = "",
}) => {
	return <Skeleton className={`h-10 w-24 ${className}`} />;
};

export const SkeletonInput: React.FC<{ className?: string }> = ({
	className = "",
}) => {
	return <Skeleton className={`h-10 w-full ${className}`} />;
};

export const SkeletonTable: React.FC<{
	rows?: number;
	columns?: number;
	className?: string;
}> = ({ rows = 5, columns = 4, className = "" }) => {
	return (
		<div className={`space-y-2 ${className}`}>
			{/* Header */}
			<div className="flex space-x-2">
				{Array.from({ length: columns }).map((_, index) => (
					<Skeleton key={index} className="h-6 flex-1" />
				))}
			</div>

			{/* Rows */}
			{Array.from({ length: rows }).map((_, rowIndex) => (
				<div key={rowIndex} className="flex space-x-2">
					{Array.from({ length: columns }).map((_, colIndex) => (
						<Skeleton key={colIndex} className="h-4 flex-1" />
					))}
				</div>
			))}
		</div>
	);
};

export default Skeleton;
