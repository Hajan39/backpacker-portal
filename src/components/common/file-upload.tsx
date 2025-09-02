import {
  AlertCircle,
  CheckCircle,
  File,
  Image,
  Loader2,
  Shield,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatFileSize,
  getFileCategory,
  isImageFile,
  validateFiles,
} from '@/utils/file-validation';
import { useAuth } from '../../contexts/auth/auth-context';
import { useToast } from '../../contexts/toast/toast-context';
import { fileUploadService } from '../../services/file-upload/file-upload-service';
import {
  DEFAULT_FILE_UPLOAD_CONFIG,
  type FileUploadConfig,
  type FileValidationResult,
  type UploadedFile,
  type UploadProgress,
  VEHICLE_IMAGE_UPLOAD_CONFIG,
} from '../../types/file-upload';
import { Button } from '../ui/button';

const MAX_RETRIES = 3;

const UPLOAD_DELAY = 2000;

type FileUploadProps = {
  config?: FileUploadConfig;
  folder?: string;
  uploadType?: 'vehicle' | 'general';
  onUploadComplete?: (files: UploadedFile[]) => void;
  onUploadProgress?: (progress: UploadProgress[]) => void;
  onValidationError?: (errors: FileValidationResult[]) => void;
  className?: string;
  multiple?: boolean;
  accept?: string;
  disabled?: boolean;
  showPreview?: boolean;
  showValidation?: boolean;
  id?: string;
};

type FileWithValidation = {
  file: File;
  validation: FileValidationResult;
  preview?: string;
  uploading?: boolean;
  uploaded?: boolean;
  error?: string;
};

const FileUpload: React.FC<FileUploadProps> = ({
  config = DEFAULT_FILE_UPLOAD_CONFIG,
  folder = 'uploads',
  uploadType = 'general',
  onUploadComplete,
  onUploadProgress,
  onValidationError,
  className = '',
  multiple = true,
  accept,
  disabled = false,
  showPreview = true,
  showValidation = true,
  id,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  // Použijeme konfiguraci pro vozidla pokud je specifikováno
  const effectiveConfig =
    uploadType === 'vehicle' ? VEHICLE_IMAGE_UPLOAD_CONFIG : config;

  const [selectedFiles, setSelectedFiles] = useState<FileWithValidation[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file selection
  const handleFileSelect = useCallback(
    async (files: File[]) => {
      if (!files.length) {
        return;
      }

      // Validate files
      const validationResults = validateFiles(files, effectiveConfig, t);
      console.log('validationResults', validationResults);
      const invalidResults = validationResults.filter(
        (result) => !result.isValid
      );

      if (invalidResults.length > 0 && onValidationError) {
        onValidationError(invalidResults);
      }

      // Create FileWithValidation objects
      const filesWithValidation: FileWithValidation[] = await Promise.all(
        files.map((file, index) => {
          const validation = validationResults[index] || {
            isValid: false,
            errors: [],
            warnings: [],
            fileInfo: {
              name: file.name,
              size: file.size,
              type: file.type,
              extension: file.name.split('.').pop() || '',
              lastModified: file.lastModified,
            },
          };

          let preview: string | undefined;
          if (showPreview && isImageFile(file)) {
            try {
              preview = URL.createObjectURL(file);
            } catch (error) {
              console.warn('Failed to create preview:', error);
            }
          }

          return {
            file,
            validation,
            preview,
          };
        })
      );

      setSelectedFiles((prev) => [...prev, ...filesWithValidation]);
    },
    [onValidationError, showPreview, t, effectiveConfig]
  );

  // Handle drag and drop
  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (!disabled) {
        setDragOver(true);
      }
    },
    [disabled]
  );

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);

      if (disabled) {
        return;
      }

      const files = Array.from(e.dataTransfer.files);
      handleFileSelect(files);
    },
    [disabled, handleFileSelect]
  );

  // Handle input change
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      handleFileSelect(files);

      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [handleFileSelect]
  );

  // Remove file
  const removeFile = useCallback((index: number) => {
    setSelectedFiles((prev) => {
      const newFiles = [...prev];
      // Cleanup preview URL
      if (newFiles[index].preview) {
        URL.revokeObjectURL(newFiles[index].preview);
      }
      newFiles.splice(index, 1);
      return newFiles;
    });
  }, []);

  // Upload files
  const uploadFiles = useCallback(async () => {
    if (!currentUser) {
      showError(
        t('fileUpload.authRequired', 'Authentication required'),
        t('fileUpload.authRequiredMessage', 'Please sign in to upload files')
      );
      return;
    }

    const validFiles = selectedFiles.filter((f) => f.validation.isValid);
    if (validFiles.length === 0) {
      showError(
        t('fileUpload.noValidFiles', 'No valid files'),
        t(
          'fileUpload.noValidFilesMessage',
          'Please select valid files to upload'
        )
      );
      return;
    }

    setUploading(true);

    try {
      const files = validFiles.map((f) => f.file);

      let uploadedFiles: UploadedFile[];

      if (uploadType === 'vehicle') {
        // Použijeme specializovanou metodu pro vozidla
        uploadedFiles = await fileUploadService.uploadVehicleImages(
          files,
          currentUser.uid,
          t,
          (progress) => {
            setUploadProgress(progress);
            if (onUploadProgress) {
              onUploadProgress(progress);
            }
          }
        );
      } else {
        // Použijeme standardní metodu
        uploadedFiles = await fileUploadService.uploadFilesWithRetry(
          files,
          currentUser.uid,
          t,
          folder,
          MAX_RETRIES,
          (progress) => {
            setUploadProgress(progress);
            if (onUploadProgress) {
              onUploadProgress(progress);
            }
          }
        );
      }

      // Mark files as uploaded
      setSelectedFiles((prev) =>
        prev.map((f) => ({
          ...f,
          uploaded: validFiles.some((vf) => vf.file === f.file),
        }))
      );

      showSuccess(
        t('fileUpload.uploadSuccess', 'Upload successful'),
        t(
          'fileUpload.uploadSuccessMessage',
          'Successfully uploaded {{count}} file(s)',
          { count: uploadedFiles.length }
        )
      );

      if (onUploadComplete) {
        onUploadComplete(uploadedFiles);
      }

      // Clear selected files after successful upload
      setTimeout(() => {
        setSelectedFiles([]);
        setUploadProgress([]);
      }, UPLOAD_DELAY);
    } catch (error) {
      console.error('Upload failed:', error);
      showError(
        t('fileUpload.uploadFailed', 'Upload failed'),
        error instanceof Error
          ? error.message
          : t('fileUpload.unknownError', 'Unknown error')
      );
    } finally {
      setUploading(false);
    }
  }, [
    currentUser,
    selectedFiles,
    folder,
    onUploadProgress,
    onUploadComplete,
    showSuccess,
    showError,
    t,
    uploadType,
  ]);

  // Get file icon
  const getFileIcon = (file: File) => {
    if (isImageFile(file)) {
      return <Image className="h-6 w-6 text-blue-500" />;
    }
    return <File className="h-6 w-6 text-gray-500" />;
  };

  // Get validation icon
  const getValidationIcon = (validation: FileValidationResult) => {
    if (validation.isValid) {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    }
    return <AlertCircle className="h-5 w-5 text-red-500" />;
  };

  const hasValidFiles = selectedFiles.some((f) => f.validation.isValid);
  const hasInvalidFiles = selectedFiles.some((f) => !f.validation.isValid);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Drop Zone */}
      <button
        className={`w-full rounded-lg border-2 border-dashed p-8 text-center transition-colors${
          dragOver
            ? 'border-primary-500 bg-primary-50'
            : 'border-gray-300 hover:border-gray-400'
        }
					${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
				`}
        disabled={disabled}
        onClick={() => {
          if (!disabled && fileInputRef.current) {
            fileInputRef.current.click();
          }
        }}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        type="button"
      >
        <input
          accept={accept || effectiveConfig.allowedTypes.join(',')}
          className="hidden"
          disabled={disabled}
          id={id}
          multiple={multiple}
          onChange={handleInputChange}
          ref={fileInputRef}
          type="file"
        />

        <Upload className="mx-auto mb-4 h-12 w-12 text-gray-400" />

        <div className="space-y-2">
          <p className="font-medium text-gray-900 text-lg">
            {t(
              'fileUpload.dropZoneTitle',
              'Drop files here or click to browse'
            )}
          </p>
          <p className="text-gray-500 text-sm">
            {t('fileUpload.dropZoneSubtitle', 'Supports')}:{' '}
            {effectiveConfig.allowedExtensions.join(', ')}
          </p>
          <p className="text-gray-400 text-xs">
            {t('fileUpload.maxSize', 'Max size')}:{' '}
            {formatFileSize(effectiveConfig.maxFileSize)} •
            {t('fileUpload.maxFiles', 'Max files')}: {effectiveConfig.maxFiles}
          </p>
        </div>

        {effectiveConfig.enableMalwareScan && (
          <div className="mt-4 flex items-center justify-center text-gray-500 text-sm">
            <Shield className="mr-2 h-4 w-4" />
            {t('fileUpload.malwareScanEnabled', 'Malware scanning enabled')}
          </div>
        )}
      </button>

      {/* File List */}
      {selectedFiles.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-lg">
              {t('fileUpload.selectedFiles', 'Selected Files')} (
              {selectedFiles.length})
            </h3>
            <Button
              disabled={uploading}
              onClick={() => {
                selectedFiles.forEach((f) => {
                  if (f.preview) {
                    URL.revokeObjectURL(f.preview);
                  }
                });
                setSelectedFiles([]);
              }}
              size="sm"
              variant="outline"
            >
              {t('fileUpload.clearAll', 'Clear All')}
            </Button>
          </div>

          <div className="max-h-64 space-y-2 overflow-y-auto">
            {selectedFiles.map((fileWithValidation, index) => (
              <div
                className="flex items-center space-x-3 rounded-lg border bg-gray-50 p-3"
                key={`file-${index}-${fileWithValidation.file.name}`}
              >
                {/* File Preview/Icon */}
                <div className="flex-shrink-0">
                  {fileWithValidation.preview ? (
                    <img
                      alt={fileWithValidation.file.name}
                      className="h-12 w-12 rounded object-cover"
                      height={48}
                      src={fileWithValidation.preview}
                      width={48}
                    />
                  ) : (
                    getFileIcon(fileWithValidation.file)
                  )}
                </div>

                {/* File Info */}
                <div className="min-w-0 flex-grow">
                  <div className="flex items-center space-x-2">
                    <p className="truncate font-medium text-gray-900 text-sm">
                      {fileWithValidation.file.name}
                    </p>
                    {showValidation &&
                      getValidationIcon(fileWithValidation.validation)}
                  </div>

                  <div className="flex items-center space-x-4 text-gray-500 text-xs">
                    <span>{formatFileSize(fileWithValidation.file.size)}</span>
                    <span>
                      {getFileCategory(fileWithValidation.file.type) ||
                        t('fileUpload.fileCategory.other', 'Other')}
                    </span>
                    {fileWithValidation.uploaded && (
                      <span className="font-medium text-green-600">
                        {t('fileUpload.uploaded', 'Uploaded')}
                      </span>
                    )}
                  </div>

                  {/* Validation Errors */}
                  {showValidation && !fileWithValidation.validation.isValid && (
                    <div className="mt-1">
                      {fileWithValidation.validation.errors.map(
                        (error, errorIndex) => (
                          <p
                            className="text-red-600 text-xs"
                            key={`error-${errorIndex}-${error.message.substring(0, 10)}`}
                          >
                            {error.message}
                          </p>
                        )
                      )}
                    </div>
                  )}

                  {/* Validation Warnings */}
                  {showValidation &&
                    fileWithValidation.validation.warnings.length > 0 && (
                      <div className="mt-1">
                        {fileWithValidation.validation.warnings.map(
                          (warning, warningIndex) => (
                            <p
                              className="text-xs text-yellow-600"
                              key={`warning-${warningIndex}-${warning.message.substring(0, 10)}`}
                            >
                              {warning.message}
                            </p>
                          )
                        )}
                      </div>
                    )}
                </div>

                {/* Upload Progress */}
                {uploading && fileWithValidation.validation.isValid && (
                  <div className="flex-shrink-0">
                    <Loader2 className="h-5 w-5 animate-spin text-primary-500" />
                  </div>
                )}

                {/* Remove Button */}
                {!uploading && (
                  <Button
                    className="flex-shrink-0"
                    onClick={() => removeFile(index)}
                    size="sm"
                    variant="ghost"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          {/* Upload Progress */}
          {uploadProgress.length > 0 && (
            <div className="space-y-2">
              {uploadProgress.map((progress) => (
                <div className="space-y-1" key={progress.fileId}>
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{progress.fileName}</span>
                    <span>{progress.percentage}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-200">
                    <div
                      className="h-2 rounded-full bg-primary-500 transition-all duration-300"
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Upload Button */}
          <div className="flex items-center justify-between border-t pt-4">
            <div className="text-gray-500 text-sm">
              {hasValidFiles && (
                <span className="text-green-600">
                  {selectedFiles.filter((f) => f.validation.isValid).length}{' '}
                  {t('fileUpload.validFiles', 'valid files')}
                </span>
              )}
              {hasValidFiles && hasInvalidFiles && ' • '}
              {hasInvalidFiles && (
                <span className="text-red-600">
                  {selectedFiles.filter((f) => !f.validation.isValid).length}{' '}
                  {t('fileUpload.invalidFiles', 'invalid files')}
                </span>
              )}
            </div>

            <Button
              className="min-w-24"
              disabled={!hasValidFiles || uploading || !currentUser}
              onClick={uploadFiles}
            >
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('fileUpload.uploading', 'Uploading...')}
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  {t('fileUpload.upload', 'Upload')}
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
export type { FileUploadProps };
