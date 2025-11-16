// File Upload Types
export type FileUploadConfig = {
  maxFileSize: number; // v bytes
  allowedTypes: string[]; // MIME types
  allowedExtensions: string[]; // file extensions
  maxFiles: number; // maximum počet souborů
  enableMalwareScan: boolean;
  enableVirusScan: boolean;
  compressionEnabled: boolean;
  compressionQuality: number; // 0-100 pro image compression
};

export type FileValidationResult = {
  isValid: boolean;
  errors: FileValidationError[];
  warnings: FileValidationWarning[];
  fileInfo: FileInfo;
};

export type FileValidationError = {
  code: keyof typeof FileValidationErrorCode;
  message: string;
  field?: string;
};

export type FileValidationWarning = {
  code: keyof typeof FileValidationWarningCode;
  message: string;
  field?: string;
};

export type FileInfo = {
  name: string;
  size: number;
  type: string;
  extension: string;
  lastModified: number;
  hash?: string; // MD5 hash pro duplicate detection
};

export type UploadProgress = {
  fileId: string;
  fileName: string;
  bytesUploaded: number;
  totalBytes: number;
  percentage: number;
  status: keyof typeof UploadStatus;
  error?: string;
  uploadedUrl?: string;
  thumbnailUrl?: string; // pro images
};

export type MalwareScanResult = {
  isClean: boolean;
  scanEngine: string;
  threatFound?: string;
  scanTime: Date;
  scanId: string;
};

export type UploadedFile = {
  id: string;
  originalName: string;
  fileName: string;
  size: number;
  type: string;
  extension: string;
  url: string;
  thumbnailUrl?: string;
  hash: string;
  uploadedAt: Date;
  uploadedBy: string;
  malwareScanResult?: MalwareScanResult;
  metadata?: Record<string, unknown>;
};

// Enums
export const FileValidationErrorCode = {
  FILE_TOO_LARGE: "FILE_TOO_LARGE",
  INVALID_FILE_TYPE: "INVALID_FILE_TYPE",
  INVALID_FILE_EXTENSION: "INVALID_FILE_EXTENSION",
  FILE_CORRUPTED: "FILE_CORRUPTED",
  MALWARE_DETECTED: "MALWARE_DETECTED",
  VIRUS_DETECTED: "VIRUS_DETECTED",
  TOO_MANY_FILES: "TOO_MANY_FILES",
  DUPLICATE_FILE: "DUPLICATE_FILE",
  UPLOAD_FAILED: "UPLOAD_FAILED",
  NETWORK_ERROR: "NETWORK_ERROR",
  PERMISSION_DENIED: "PERMISSION_DENIED",
} as const;

export const FileValidationWarningCode = {
  LARGE_FILE_SIZE: "LARGE_FILE_SIZE",
  UNCOMMON_FILE_TYPE: "UNCOMMON_FILE_TYPE",
  OLD_FILE: "OLD_FILE",
  COMPRESSION_RECOMMENDED: "COMPRESSION_RECOMMENDED",
} as const;

export const UploadStatus = {
  PENDING: "PENDING",
  UPLOADING: "UPLOADING",
  PROCESSING: "PROCESSING",
  SCANNING: "SCANNING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
} as const;

// Predefined configurations
export const DEFAULT_FILE_UPLOAD_CONFIG: FileUploadConfig = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  allowedExtensions: [
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".gif",
    ".pdf",
    ".txt",
    ".doc",
    ".docx",
  ],
  maxFiles: 5,
  enableMalwareScan: import.meta.env.VITE_ENABLE_MALWARE_SCAN === "true",
  enableVirusScan: import.meta.env.VITE_ENABLE_MALWARE_SCAN === "true",
  compressionEnabled: true,
  compressionQuality: 80,
};

export const IMAGE_UPLOAD_CONFIG: FileUploadConfig = {
  maxFileSize: 5 * 1024 * 1024, // 5MB
  allowedTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".gif"],
  maxFiles: 10,
  enableMalwareScan: import.meta.env.VITE_ENABLE_MALWARE_SCAN === "true",
  enableVirusScan: false,
  compressionEnabled: true,
  compressionQuality: 85,
};

export const DOCUMENT_UPLOAD_CONFIG: FileUploadConfig = {
  maxFileSize: 50 * 1024 * 1024, // 50MB
  allowedTypes: [
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  allowedExtensions: [".pdf", ".txt", ".doc", ".docx", ".xls", ".xlsx"],
  maxFiles: 3,
  enableMalwareScan: import.meta.env.VITE_ENABLE_MALWARE_SCAN === "true",
  enableVirusScan: import.meta.env.VITE_ENABLE_MALWARE_SCAN === "true",
  compressionEnabled: false,
  compressionQuality: 100,
};

export const VEHICLE_IMAGE_UPLOAD_CONFIG: FileUploadConfig = {
  maxFileSize: 3 * 1024 * 1024, // 3MB - menší limit pro rychlejší nahrávání
  allowedTypes: ["image/jpeg", "image/png", "image/webp"],
  allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
  maxFiles: 8, // více fotek pro vozidla
  enableMalwareScan: import.meta.env.VITE_ENABLE_MALWARE_SCAN === "true",
  enableVirusScan: false, // není potřeba pro obrázky
  compressionEnabled: true,
  compressionQuality: 75, // nižší kvalita pro menší velikost
};

// File categories
export const FILE_CATEGORIES = {
  IMAGES: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/svg+xml",
  ],
  DOCUMENTS: [
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  SPREADSHEETS: [
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
  ],
  ARCHIVES: [
    "application/zip",
    "application/x-rar-compressed",
    "application/x-7z-compressed",
  ],
} as const;

export type FileCategory = keyof typeof FILE_CATEGORIES;
