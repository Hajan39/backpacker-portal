import {
	AlertCircle,
	CheckCircle,
	File,
	Image,
	Loader2,
	Shield,
	Upload,
	X,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/auth/auth-context";
import { useToast } from "../../contexts/toast/toast-context";
import { fileUploadService } from "../../services/file-upload/file-upload-service";
import {
	DEFAULT_FILE_UPLOAD_CONFIG,
	type FileUploadConfig,
	type FileValidationResult,
	type UploadedFile,
	type UploadProgress,
} from "../../types/file-upload";
import {
	formatFileSize,
	getFileCategory,
	isImageFile,
} from "../../utils/file-validation";
import { Button } from "../ui";

interface FileUploadProps {
	config?: FileUploadConfig;
	folder?: string;
	onUploadComplete?: (files: UploadedFile[]) => void;
	onUploadProgress?: (progress: UploadProgress[]) => void;
	onValidationError?: (errors: FileValidationResult[]) => void;
	className?: string;
	multiple?: boolean;
	accept?: string;
	disabled?: boolean;
	showPreview?: boolean;
	showValidation?: boolean;
}

interface FileWithValidation {
	file: File;
	validation: FileValidationResult;
	preview?: string;
	uploading?: boolean;
	uploaded?: boolean;
	error?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
	config = DEFAULT_FILE_UPLOAD_CONFIG,
	folder = "uploads",
	onUploadComplete,
	onUploadProgress,
	onValidationError,
	className = "",
	multiple = true,
	accept,
	disabled = false,
	showPreview = true,
	showValidation = true,
}) => {
	const { t } = useTranslation();
	const { currentUser } = useAuth();
	const { showSuccess, showError } = useToast();

	const [selectedFiles, setSelectedFiles] = useState<FileWithValidation[]>([]);
	const [dragOver, setDragOver] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);

	const fileInputRef = useRef<HTMLInputElement>(null);

	// Handle file selection
	const handleFileSelect = useCallback(
		async (files: File[]) => {
			if (!files.length) return;

			// Validate files
			const validationResults = fileUploadService.validateFiles(files);
			const invalidResults = validationResults.filter(
				(result) => !result.isValid,
			);

			if (invalidResults.length > 0 && onValidationError) {
				onValidationError(invalidResults);
			}

			// Create FileWithValidation objects
			const filesWithValidation: FileWithValidation[] = await Promise.all(
				files.map(async (file, index) => {
					const validation = validationResults[index] || {
						isValid: false,
						errors: [],
						warnings: [],
						fileInfo: {
							name: file.name,
							size: file.size,
							type: file.type,
							extension: file.name.split(".").pop() || "",
							lastModified: file.lastModified,
						},
					};

					let preview: string | undefined;
					if (showPreview && isImageFile(file)) {
						try {
							preview = URL.createObjectURL(file);
						} catch (error) {
							console.warn("Failed to create preview:", error);
						}
					}

					return {
						file,
						validation,
						preview,
					};
				}),
			);

			setSelectedFiles((prev) => [...prev, ...filesWithValidation]);
		},
		[onValidationError, showPreview],
	);

	// Handle drag and drop
	const handleDragOver = useCallback(
		(e: React.DragEvent) => {
			e.preventDefault();
			if (!disabled) {
				setDragOver(true);
			}
		},
		[disabled],
	);

	const handleDragLeave = useCallback((e: React.DragEvent) => {
		e.preventDefault();
		setDragOver(false);
	}, []);

	const handleDrop = useCallback(
		(e: React.DragEvent) => {
			e.preventDefault();
			setDragOver(false);

			if (disabled) return;

			const files = Array.from(e.dataTransfer.files);
			handleFileSelect(files);
		},
		[disabled, handleFileSelect],
	);

	// Handle input change
	const handleInputChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const files = Array.from(e.target.files || []);
			handleFileSelect(files);

			// Reset input
			if (fileInputRef.current) {
				fileInputRef.current.value = "";
			}
		},
		[handleFileSelect],
	);

	// Remove file
	const removeFile = useCallback((index: number) => {
		setSelectedFiles((prev) => {
			const newFiles = [...prev];
			// Cleanup preview URL
			if (newFiles[index].preview) {
				URL.revokeObjectURL(newFiles[index].preview!);
			}
			newFiles.splice(index, 1);
			return newFiles;
		});
	}, []);

	// Upload files
	const uploadFiles = useCallback(async () => {
		if (!currentUser) {
			showError("Authentication required", "Please sign in to upload files");
			return;
		}

		const validFiles = selectedFiles.filter((f) => f.validation.isValid);
		if (validFiles.length === 0) {
			showError("No valid files", "Please select valid files to upload");
			return;
		}

		setUploading(true);

		try {
			const files = validFiles.map((f) => f.file);

			const uploadedFiles = await fileUploadService.uploadFilesWithRetry(
				files,
				currentUser.uid,
				folder,
				3,
				(progress) => {
					setUploadProgress(progress);
					if (onUploadProgress) {
						onUploadProgress(progress);
					}
				},
			);

			// Mark files as uploaded
			setSelectedFiles((prev) =>
				prev.map((f) => ({
					...f,
					uploaded: validFiles.some((vf) => vf.file === f.file),
				})),
			);

			showSuccess(
				"Upload successful",
				`Successfully uploaded ${uploadedFiles.length} file(s)`,
			);

			if (onUploadComplete) {
				onUploadComplete(uploadedFiles);
			}

			// Clear selected files after successful upload
			setTimeout(() => {
				setSelectedFiles([]);
				setUploadProgress([]);
			}, 2000);
		} catch (error) {
			console.error("Upload failed:", error);
			showError(
				"Upload failed",
				error instanceof Error ? error.message : "Unknown error",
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
			<div
				className={`
					border-2 border-dashed rounded-lg p-8 text-center transition-colors
					${
						dragOver
							? "border-primary-500 bg-primary-50"
							: "border-gray-300 hover:border-gray-400"
					}
					${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
				`}
				onDragOver={handleDragOver}
				onDragLeave={handleDragLeave}
				onDrop={handleDrop}
				onClick={() => !disabled && fileInputRef.current?.click()}
			>
				<input
					ref={fileInputRef}
					type="file"
					multiple={multiple}
					accept={accept || config.allowedTypes.join(",")}
					onChange={handleInputChange}
					className="hidden"
					disabled={disabled}
				/>

				<Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />

				<div className="space-y-2">
					<p className="text-lg font-medium text-gray-900">
						{t(
							"fileUpload.dropZoneTitle",
							"Drop files here or click to browse",
						)}
					</p>
					<p className="text-sm text-gray-500">
						{t("fileUpload.dropZoneSubtitle", "Supports")}:{" "}
						{config.allowedExtensions.join(", ")}
					</p>
					<p className="text-xs text-gray-400">
						{t("fileUpload.maxSize", "Max size")}:{" "}
						{formatFileSize(config.maxFileSize)} •
						{t("fileUpload.maxFiles", "Max files")}: {config.maxFiles}
					</p>
				</div>

				{config.enableMalwareScan && (
					<div className="flex items-center justify-center mt-4 text-sm text-gray-500">
						<Shield className="h-4 w-4 mr-2" />
						{t("fileUpload.malwareScanEnabled", "Malware scanning enabled")}
					</div>
				)}
			</div>

			{/* File List */}
			{selectedFiles.length > 0 && (
				<div className="space-y-3">
					<div className="flex items-center justify-between">
						<h3 className="text-lg font-medium">
							{t("fileUpload.selectedFiles", "Selected Files")} (
							{selectedFiles.length})
						</h3>
						<Button
							variant="outline"
							size="sm"
							onClick={() => {
								selectedFiles.forEach((f) => {
									if (f.preview) {
										URL.revokeObjectURL(f.preview);
									}
								});
								setSelectedFiles([]);
							}}
							disabled={uploading}
						>
							{t("fileUpload.clearAll", "Clear All")}
						</Button>
					</div>

					<div className="space-y-2 max-h-64 overflow-y-auto">
						{selectedFiles.map((fileWithValidation, index) => (
							<div
								key={index}
								className="flex items-center space-x-3 p-3 border rounded-lg bg-gray-50"
							>
								{/* File Preview/Icon */}
								<div className="flex-shrink-0">
									{fileWithValidation.preview ? (
										<img
											src={fileWithValidation.preview}
											alt={fileWithValidation.file.name}
											className="h-12 w-12 object-cover rounded"
										/>
									) : (
										getFileIcon(fileWithValidation.file)
									)}
								</div>

								{/* File Info */}
								<div className="flex-grow min-w-0">
									<div className="flex items-center space-x-2">
										<p className="text-sm font-medium text-gray-900 truncate">
											{fileWithValidation.file.name}
										</p>
										{showValidation &&
											getValidationIcon(fileWithValidation.validation)}
									</div>

									<div className="flex items-center space-x-4 text-xs text-gray-500">
										<span>{formatFileSize(fileWithValidation.file.size)}</span>
										<span>
											{getFileCategory(fileWithValidation.file.type) || "Other"}
										</span>
										{fileWithValidation.uploaded && (
											<span className="text-green-600 font-medium">
												{t("fileUpload.uploaded", "Uploaded")}
											</span>
										)}
									</div>

									{/* Validation Errors */}
									{showValidation && !fileWithValidation.validation.isValid && (
										<div className="mt-1">
											{fileWithValidation.validation.errors.map(
												(error, errorIndex) => (
													<p key={errorIndex} className="text-xs text-red-600">
														{error.message}
													</p>
												),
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
															key={warningIndex}
															className="text-xs text-yellow-600"
														>
															{warning.message}
														</p>
													),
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
										variant="ghost"
										size="sm"
										onClick={() => removeFile(index)}
										className="flex-shrink-0"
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
								<div key={progress.fileId} className="space-y-1">
									<div className="flex justify-between text-sm">
										<span className="truncate">{progress.fileName}</span>
										<span>{progress.percentage}%</span>
									</div>
									<div className="w-full bg-gray-200 rounded-full h-2">
										<div
											className="bg-primary-500 h-2 rounded-full transition-all duration-300"
											style={{ width: `${progress.percentage}%` }}
										/>
									</div>
								</div>
							))}
						</div>
					)}

					{/* Upload Button */}
					<div className="flex items-center justify-between pt-4 border-t">
						<div className="text-sm text-gray-500">
							{hasValidFiles && (
								<span className="text-green-600">
									{selectedFiles.filter((f) => f.validation.isValid).length}{" "}
									valid files
								</span>
							)}
							{hasValidFiles && hasInvalidFiles && " • "}
							{hasInvalidFiles && (
								<span className="text-red-600">
									{selectedFiles.filter((f) => !f.validation.isValid).length}{" "}
									invalid files
								</span>
							)}
						</div>

						<Button
							onClick={uploadFiles}
							disabled={!hasValidFiles || uploading || !currentUser}
							className="min-w-24"
						>
							{uploading ? (
								<>
									<Loader2 className="h-4 w-4 mr-2 animate-spin" />
									{t("fileUpload.uploading", "Uploading...")}
								</>
							) : (
								<>
									<Upload className="h-4 w-4 mr-2" />
									{t("fileUpload.upload", "Upload")}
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
