import { lazy, Suspense } from 'react';
import type { FileUploadProps } from './file-upload';

// Lazy load the heavy FileUpload component
const FileUploadComponent = lazy(() => import('./file-upload'));

// Loading skeleton for FileUpload
const FileUploadSkeleton = () => (
  <div className="animate-pulse rounded-lg border-2 border-gray-300 border-dashed p-8 text-center">
    <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-gray-200" />
    <div className="mx-auto mb-2 h-4 w-1/2 rounded bg-gray-200" />
    <div className="mx-auto h-3 w-1/3 rounded bg-gray-200" />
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
export type { FileUploadProps } from './file-upload';
