import { lazy, Suspense } from "react";
import type { FileUploadProps } from "./file-upload";

// Lazy load the heavy FileUpload component
const FileUploadComponent = lazy(() => import("./file-upload"));

// Loading skeleton for FileUpload
const FileUploadSkeleton = () => (
	<div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center animate-pulse">
		<div className="mx-auto h-12 w-12 bg-gray-200 rounded-full mb-4"></div>
		<div className="h-4 bg-gray-200 rounded w-1/2 mx-auto mb-2"></div>
		<div className="h-3 bg-gray-200 rounded w-1/3 mx-auto"></div>
	</div>
);

// Lazy wrapper component
const FileUploadLazy: React.FC<FileUploadProps> = (props) => {
	return (
		<Suspense fallback={<FileUploadSkeleton />}>
			<FileUploadComponent {...props} />
		</Suspense>
	);
};

export default FileUploadLazy;
export type { FileUploadProps };
