import type { TFunction } from "i18next";
import {
  FILE_CATEGORIES,
  type FileCategory,
  type FileInfo,
  type FileUploadConfig,
  type FileValidationError,
  FileValidationErrorCode,
  type FileValidationResult,
  type FileValidationWarning,
  FileValidationWarningCode,
} from "../types/file-upload";

// Constants for magic numbers
const LARGE_FILE_THRESHOLD = 0.8;
const DAYS_IN_YEAR = 365;
const HOURS_IN_DAY = 24;
const MINUTES_IN_HOUR = 60;
const SECONDS_IN_MINUTE = 60;
const MILLISECONDS_IN_SECOND = 1000;
const BYTES_IN_KB = 1024;
const BYTES_IN_MB = 1024 * 1024;
const HEX_BASE = 16;
const HEX_PADDING = 2;
const DEFAULT_IMAGE_QUALITY = 0.8;
const DEFAULT_MAX_WIDTH = 1920;
const DEFAULT_MAX_HEIGHT = 1080;
const DEFAULT_THUMBNAIL_SIZE = 200;
const JPEG_QUALITY = 0.8;

// Vehicle-specific constants
const VEHICLE_MAX_WIDTH = 1600; // menší rozměry pro vozidla
const VEHICLE_MAX_HEIGHT = 1200;
const VEHICLE_IMAGE_QUALITY = 0.75; // nižší kvalita pro menší velikost
const VEHICLE_THUMBNAIL_SIZE = 150; // menší náhledy

/**
 * Validates file according to configuration
 */
export function validateFile(
  file: File,
  config: FileUploadConfig,
  t: TFunction<string, string>
): FileValidationResult {
  const errors: FileValidationError[] = [];
  const warnings: FileValidationWarning[] = [];

  const fileInfo: FileInfo = {
    name: file.name,
    size: file.size,
    type: file.type,
    extension: getFileExtension(file.name),
    lastModified: file.lastModified,
  };

  // File size validation
  if (file.size > config.maxFileSize) {
    errors.push({
      code: FileValidationErrorCode.FILE_TOO_LARGE,
      message: t("file-validation.fileTooLarge", {
        size: formatFileSize(file.size),
        maxSize: formatFileSize(config.maxFileSize),
      }),
      field: "size",
    });
  }

  // Warning for large files (80% of max)
  if (file.size > config.maxFileSize * LARGE_FILE_THRESHOLD) {
    warnings.push({
      code: FileValidationWarningCode.LARGE_FILE_SIZE,
      message: t("file-validation.fileSizeApproachingMax", {
        size: formatFileSize(file.size),
      }),
      field: "size",
    });
  }

  // MIME type validation
  if (!config.allowedTypes.includes(file.type)) {
    errors.push({
      code: FileValidationErrorCode.INVALID_FILE_TYPE,
      message: t("file-validation.invalidFileType", {
        type: file.type,
        allowedTypes: config.allowedTypes.join(", "),
      }),
      field: "type",
    });
  }

  // Extension validation
  const extension = getFileExtension(file.name).toLowerCase();
  if (!config.allowedExtensions.includes(extension)) {
    errors.push({
      code: FileValidationErrorCode.INVALID_FILE_EXTENSION,
      message: t("file-validation.invalidFileExtension", {
        extension,
        allowedExtensions: config.allowedExtensions.join(", "),
      }),
      field: "extension",
    });
  }

  // Empty file validation
  if (file.size === 0) {
    errors.push({
      code: FileValidationErrorCode.FILE_CORRUPTED,
      message: t("file-validation.fileCorrupted"),
      field: "size",
    });
  }

  // Warning for uncommon file types
  if (!isCommonFileType(file.type)) {
    warnings.push({
      code: FileValidationWarningCode.UNCOMMON_FILE_TYPE,
      message: t("file-validation.uncommonFileType", {
        type: file.type,
      }),
      field: "type",
    });
  }

  // Warning pro staré soubory (starší než 1 rok)
  const oneYearAgo =
    Date.now() -
    DAYS_IN_YEAR *
      HOURS_IN_DAY *
      MINUTES_IN_HOUR *
      SECONDS_IN_MINUTE *
      MILLISECONDS_IN_SECOND;
  if (file.lastModified < oneYearAgo) {
    warnings.push({
      code: FileValidationWarningCode.OLD_FILE,
      message: t("file-validation.oldFile"),
      field: "lastModified",
    });
  }

  // Recommendation pro kompresi obrázků
  if (
    isImageFile(file) &&
    file.size > BYTES_IN_MB &&
    config.compressionEnabled
  ) {
    warnings.push({
      code: FileValidationWarningCode.COMPRESSION_RECOMMENDED,
      message: t("file-validation.imageCompressionRecommended"),
      field: "compression",
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    fileInfo,
  };
}

/**
 * Validates list of files
 */
export function validateFiles(
  files: File[],
  config: FileUploadConfig,
  t: TFunction<string, string>
): FileValidationResult[] {
  const results: FileValidationResult[] = [];

  // File count validation
  if (files.length > config.maxFiles) {
    const errorResult: FileValidationResult = {
      isValid: false,
      errors: [
        {
          code: FileValidationErrorCode.TOO_MANY_FILES,
          message: t("file-validation.tooManyFiles", {
            maxFiles: config.maxFiles,
            selectedFiles: files.length,
          }),
          field: "count",
        },
      ],
      warnings: [],
      fileInfo: {
        name: "",
        size: 0,
        type: "",
        extension: "",
        lastModified: 0,
      },
    };
    return [errorResult];
  }

  // Individual file validation
  for (const file of files) {
    results.push(validateFile(file, config, t));
  }

  // Duplicate file detection
  const duplicateResults = detectDuplicateFiles(files, t);
  results.push(...duplicateResults);

  return results;
}

/**
 * Detects duplicate files by name and size
 */
export function detectDuplicateFiles(
  files: File[],
  t: TFunction<string, string>
): FileValidationResult[] {
  const seenFiles = new Map<string, number>();
  const duplicateResults: FileValidationResult[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const key = `${file.name}_${file.size}`;

    if (seenFiles.has(key)) {
      duplicateResults.push({
        isValid: false,
        errors: [
          {
            code: FileValidationErrorCode.DUPLICATE_FILE,
            message: t("file-validation.duplicateFile", {
              name: file.name,
            }),
            field: "duplicate",
          },
        ],
        warnings: [],
        fileInfo: {
          name: file.name,
          size: file.size,
          type: file.type,
          extension: getFileExtension(file.name),
          lastModified: file.lastModified,
        },
      });
    } else {
      seenFiles.set(key, i);
    }
  }

  return duplicateResults;
}

/**
 * Gets file extension
 */
export function getFileExtension(fileName: string): string {
  const lastDotIndex = fileName.lastIndexOf(".");
  return lastDotIndex !== -1 ? fileName.substring(lastDotIndex) : "";
}

/**
 * Formats file size to human-readable format
 */
export function formatFileSize(bytes: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= BYTES_IN_KB && unitIndex < units.length - 1) {
    size /= BYTES_IN_KB;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Checks if file is an image
 */
export function isImageFile(file: File): boolean {
  return (FILE_CATEGORIES.IMAGES as readonly string[]).includes(file.type);
}

/**
 * Checks if file is a document
 */
export function isDocumentFile(file: File): boolean {
  return (FILE_CATEGORIES.DOCUMENTS as readonly string[]).includes(file.type);
}

/**
 * Checks if file type is common
 */
export function isCommonFileType(mimeType: string): boolean {
  const commonTypes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];
  return commonTypes.includes(mimeType);
}

/**
 * Gets file category
 */
export function getFileCategory(mimeType: string): FileCategory | null {
  for (const [category, types] of Object.entries(FILE_CATEGORIES)) {
    if ((types as readonly string[]).includes(mimeType)) {
      return category as FileCategory;
    }
  }
  return null;
}

/**
 * Creates MD5 hash from file
 */
export async function generateFileHash(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new Uint8Array(arrayBuffer)
  );
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray
    .map((b) => b.toString(HEX_BASE).padStart(HEX_PADDING, "0"))
    .join("");
}

/**
 * Compresses image if possible
 */
export function compressImage(
  file: File,
  quality = DEFAULT_IMAGE_QUALITY,
  maxWidth = DEFAULT_MAX_WIDTH,
  maxHeight = DEFAULT_MAX_HEIGHT
): Promise<File> {
  return new Promise((resolve, reject) => {
    if (!isImageFile(file)) {
      resolve(file);
      return;
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      // Calculate new dimensions
      let { width, height } = img;
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      if (height > maxHeight) {
        width = (width * maxHeight) / height;
        height = maxHeight;
      }

      canvas.width = width;
      canvas.height = height;

      // Draw compressed image
      ctx?.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: file.lastModified,
            });
            resolve(compressedFile);
          } else {
            reject(new Error("Failed to compress image"));
          }
        },
        file.type,
        quality
      );
    };

    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Compresses vehicle image with optimized settings
 */
export function compressVehicleImage(file: File): Promise<File> {
  return compressImage(
    file,
    VEHICLE_IMAGE_QUALITY,
    VEHICLE_MAX_WIDTH,
    VEHICLE_MAX_HEIGHT
  );
}

/**
 * Creates thumbnail for image
 */
export function createImageThumbnail(
  file: File,
  maxSize = DEFAULT_THUMBNAIL_SIZE
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!isImageFile(file)) {
      reject(new Error("File is not an image"));
      return;
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      const { width, height } = img;
      const aspectRatio = width / height;

      let thumbnailWidth = maxSize;
      let thumbnailHeight = maxSize;

      if (aspectRatio > 1) {
        thumbnailHeight = maxSize / aspectRatio;
      } else {
        thumbnailWidth = maxSize * aspectRatio;
      }

      canvas.width = thumbnailWidth;
      canvas.height = thumbnailHeight;

      ctx?.drawImage(img, 0, 0, thumbnailWidth, thumbnailHeight);
      resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
    };

    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Creates vehicle thumbnail with optimized size
 */
export function createVehicleThumbnail(file: File): Promise<string> {
  return createImageThumbnail(file, VEHICLE_THUMBNAIL_SIZE);
}
