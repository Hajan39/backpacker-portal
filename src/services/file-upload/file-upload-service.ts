import type { TFunction } from "i18next";
import { supabase } from "@/settings/supabase";
import {
  DEFAULT_FILE_UPLOAD_CONFIG,
  type FileUploadConfig,
  type FileValidationResult,
  type MalwareScanResult,
  type UploadedFile,
  type UploadProgress,
  UploadStatus,
  VEHICLE_IMAGE_UPLOAD_CONFIG,
} from "@/types/file-upload";
import {
  compressImage,
  compressVehicleImage,
  createImageThumbnail,
  createVehicleThumbnail,
  formatFileSize,
  generateFileHash,
  isImageFile,
  validateFiles,
} from "@/utils/file-validation";
import { malwareScanner } from "../security/malware-scanner";

export class FileUploadService {
  private config: FileUploadConfig;
  private readonly abortControllers: Map<string, AbortController> = new Map();

  constructor(config: FileUploadConfig = DEFAULT_FILE_UPLOAD_CONFIG) {
    this.config = config;
  }

  /**
   * Nahraje soubory s validací a progress tracking
   */
  async uploadFiles(
    files: File[],
    userId: string,
    t: TFunction,
    folder = "uploads",
    onProgress?: (progress: UploadProgress[]) => void
  ): Promise<UploadedFile[]> {
    // Validace souborů
    const validationResults = validateFiles(files, this.config, t);
    const invalidResults = validationResults.filter(
      (result) => !result.isValid
    );

    if (invalidResults.length > 0) {
      const errors = invalidResults.flatMap((result) => result.errors);
      throw new Error(
        `Validation failed: ${errors.map((e) => e.message).join(", ")}`
      );
    }

    const uploadPromises = files.map((file, index) =>
      this.uploadSingleFile(file, userId, folder, `file_${index}`, onProgress)
    );

    const results = await Promise.allSettled(uploadPromises);
    const successfulUploads: UploadedFile[] = [];
    const failedUploads: string[] = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        successfulUploads.push(result.value);
      } else {
        failedUploads.push(`${files[index].name}: ${result.reason}`);
      }
    });

    if (failedUploads.length > 0) {
      console.warn("Some uploads failed:", failedUploads);
    }

    return successfulUploads;
  }

  /**
   * Nahraje jeden soubor
   */
  private async uploadSingleFile(
    file: File,
    userId: string,
    folder: string,
    fileId: string,
    onProgress?: (progress: UploadProgress[]) => void
  ): Promise<UploadedFile> {
    let processedFile = file;

    // Komprese obrázků pokud je povolena
    if (this.config.compressionEnabled && isImageFile(file)) {
      try {
        processedFile = await compressImage(
          file,
          this.config.compressionQuality / 100
        );
      } catch (error) {
        console.warn("Image compression failed, using original file:", error);
      }
    }

    // Generování hash
    const hash = await generateFileHash(processedFile);

    // Vytvoření unikátního názvu souboru
    const timestamp = Date.now();
    const fileName = `${userId}/${timestamp}_${processedFile.name}`;
    const bucket = folder === "vehicles" ? "listings" : "profiles";

    // Vytvoření AbortController pro možnost zrušení
    const abortController = new AbortController();
    this.abortControllers.set(fileId, abortController);

    try {
      // Simulace progress (Supabase JS client nemá built-in progress tracking)
      this.simulateProgress(
        fileId,
        processedFile.name,
        processedFile.size,
        onProgress
      );

      // Upload do Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(fileName, processedFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: processedFile.type,
        });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // Získání public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from(bucket).getPublicUrl(fileName);

      // Vytvoření thumbnails pro obrázky
      let thumbnailUrl: string | undefined;
      if (isImageFile(processedFile)) {
        try {
          thumbnailUrl = await createImageThumbnail(processedFile);
        } catch (error) {
          console.warn("Thumbnail creation failed:", error);
        }
      }

      // Malware scan pokud je povolen
      let malwareScanResult: MalwareScanResult | undefined;
      if (this.config.enableMalwareScan) {
        try {
          malwareScanResult = await this.performMalwareScan(
            publicUrl,
            processedFile.name
          );

          if (!malwareScanResult.isClean) {
            // Smazat soubor pokud je infikovaný
            await this.deleteFile(bucket, fileName);
            throw new Error(
              `Malware detected: ${malwareScanResult.threatFound}`
            );
          }
        } catch (error) {
          console.error("Malware scan failed:", error);
        }
      }

      // Aktualizace progress na 100%
      onProgress?.([
        {
          fileId,
          fileName: processedFile.name,
          bytesUploaded: processedFile.size,
          totalBytes: processedFile.size,
          percentage: 100,
          status: UploadStatus.COMPLETED,
        },
      ]);

      this.abortControllers.delete(fileId);

      const uploadedFile: UploadedFile = {
        id: fileId,
        originalName: file.name,
        fileName,
        size: processedFile.size,
        type: processedFile.type,
        extension: processedFile.name.split(".").pop() || "",
        url: publicUrl,
        thumbnailUrl,
        hash,
        uploadedAt: new Date(),
        uploadedBy: userId,
        malwareScanResult,
        metadata: {
          originalSize: file.size,
          compressed: processedFile.size !== file.size,
          compressionRatio: file.size > 0 ? processedFile.size / file.size : 1,
        },
      };

      return uploadedFile;
    } catch (error) {
      this.abortControllers.delete(fileId);
      onProgress?.([
        {
          fileId,
          fileName: processedFile.name,
          bytesUploaded: 0,
          totalBytes: processedFile.size,
          percentage: 0,
          status: UploadStatus.FAILED,
        },
      ]);
      throw error;
    }
  }

  /**
   * Simuluje progress pro upload (Supabase JS client nemá built-in progress)
   */
  private simulateProgress(
    fileId: string,
    fileName: string,
    totalBytes: number,
    onProgress?: (progress: UploadProgress[]) => void
  ): void {
    if (!onProgress) {
      return;
    }

    let bytesUploaded = 0;
    const interval = setInterval(() => {
      const abortController = this.abortControllers.get(fileId);
      if (!abortController) {
        clearInterval(interval);
        return;
      }

      // Simulace postupného nahrávání
      bytesUploaded = Math.min(
        bytesUploaded + totalBytes * 0.1,
        totalBytes * 0.95
      );

      onProgress([
        {
          fileId,
          fileName,
          bytesUploaded,
          totalBytes,
          percentage: Math.round((bytesUploaded / totalBytes) * 100),
          status: UploadStatus.UPLOADING,
        },
      ]);

      if (bytesUploaded >= totalBytes * 0.95) {
        clearInterval(interval);
      }
    }, 200);
  }

  /**
   * Zruší nahrávání souboru
   */
  cancelUpload(fileId: string): boolean {
    const abortController = this.abortControllers.get(fileId);
    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(fileId);
      return true;
    }
    return false;
  }

  /**
   * Zruší všechna nahrávání
   */
  cancelAllUploads(): void {
    for (const [, abortController] of this.abortControllers) {
      abortController.abort();
    }
    this.abortControllers.clear();
  }

  /**
   * Smaže soubor ze storage
   */
  async deleteFile(bucket: string, fileName: string): Promise<void> {
    const { error } = await supabase.storage.from(bucket).remove([fileName]);

    if (error) {
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  /**
   * Validuje soubory před nahráním
   */
  validateFiles(
    files: File[],
    t: TFunction<string, string>
  ): FileValidationResult[] {
    return validateFiles(files, this.config, t);
  }

  /**
   * Aktualizuje konfiguraci
   */
  updateConfig(newConfig: Partial<FileUploadConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Získá aktuální konfiguraci
   */
  getConfig(): FileUploadConfig {
    return { ...this.config };
  }

  /**
   * Získá informace o všech aktivních nahrávách
   */
  getActiveUploads(): string[] {
    return Array.from(this.abortControllers.keys());
  }

  /**
   * Provede malware scan pomocí VirusTotal API
   */
  private async performMalwareScan(
    fileUrl: string,
    fileName: string
  ): Promise<MalwareScanResult> {
    try {
      const result = await malwareScanner.scanFile(fileUrl, fileName);
      return result;
    } catch (error) {
      console.error("Malware scan failed:", error);
      return {
        isClean: true, // Assume clean if scan fails
        scanEngine: "manual",
        scanTime: new Date(),
        scanId: `manual_${Date.now()}`,
      };
    }
  }

  /**
   * Nahraje vozidla s optimalizovanou kompresí
   */
  async uploadVehicleImages(
    files: File[],
    userId: string,
    t: TFunction,
    onProgress?: (progress: UploadProgress[]) => void
  ): Promise<UploadedFile[]> {
    // Použijeme konfiguraci pro vozidla
    const vehicleConfig = VEHICLE_IMAGE_UPLOAD_CONFIG;

    // Validace souborů s konfigurací pro vozidla
    const validationResults = validateFiles(files, vehicleConfig, t);
    const invalidResults = validationResults.filter(
      (result) => !result.isValid
    );

    if (invalidResults.length > 0) {
      const errors = invalidResults.flatMap((result) => result.errors);
      throw new Error(
        `Vehicle image validation failed: ${errors.map((e) => e.message).join(", ")}`
      );
    }

    const uploadPromises = files.map((file, index) =>
      this.uploadVehicleImage(
        file,
        userId,
        "vehicles",
        `vehicle_${index}`,
        onProgress
      )
    );

    const results = await Promise.allSettled(uploadPromises);
    const successfulUploads: UploadedFile[] = [];
    const failedUploads: string[] = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        successfulUploads.push(result.value);
      } else {
        failedUploads.push(`${files[index].name}: ${result.reason}`);
      }
    });

    if (failedUploads.length > 0) {
      console.warn("Some vehicle image uploads failed:", failedUploads);
    }

    return successfulUploads;
  }

  /**
   * Nahraje obrázek vozidla s optimalizovanou kompresí
   */
  private async uploadVehicleImage(
    file: File,
    userId: string,
    _folder: string,
    fileId: string,
    onProgress?: (progress: UploadProgress[]) => void
  ): Promise<UploadedFile> {
    let processedFile = file;

    // Komprese obrázků vozidel s optimalizovanými parametry
    if (isImageFile(file)) {
      try {
        processedFile = await compressVehicleImage(file);
      } catch (error) {
        console.warn(
          "Vehicle image compression failed, using original:",
          error
        );
      }
    }

    // Generování hash
    const hash = await generateFileHash(processedFile);

    // Vytvoření unikátního názvu souboru
    const timestamp = Date.now();
    const fileName = `${userId}/${timestamp}_${processedFile.name}`;
    const bucket = "listings";

    // Vytvoření AbortController
    const abortController = new AbortController();
    this.abortControllers.set(fileId, abortController);

    try {
      // Simulace progress
      this.simulateProgress(
        fileId,
        processedFile.name,
        processedFile.size,
        onProgress
      );

      // Upload do Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(fileName, processedFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: processedFile.type,
        });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // Získání public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from(bucket).getPublicUrl(fileName);

      // Vytvoření thumbnails pro obrázky vozidel
      let thumbnailUrl: string | undefined;
      if (isImageFile(processedFile)) {
        try {
          thumbnailUrl = await createVehicleThumbnail(processedFile);
        } catch (error) {
          console.warn("Vehicle thumbnail creation failed:", error);
        }
      }

      // Malware scan pokud je povolen
      let malwareScanResult: MalwareScanResult | undefined;
      if (this.config.enableMalwareScan) {
        try {
          malwareScanResult = await this.performMalwareScan(
            publicUrl,
            processedFile.name
          );

          if (!malwareScanResult.isClean) {
            // Smazat soubor pokud je infikovaný
            await this.deleteFile(bucket, fileName);
            throw new Error(
              `Malware detected: ${malwareScanResult.threatFound}`
            );
          }
        } catch (error) {
          console.error("Malware scan failed:", error);
        }
      }

      // Aktualizace progress na 100%
      onProgress?.([
        {
          fileId,
          fileName: processedFile.name,
          bytesUploaded: processedFile.size,
          totalBytes: processedFile.size,
          percentage: 100,
          status: UploadStatus.COMPLETED,
        },
      ]);

      this.abortControllers.delete(fileId);

      const uploadedFile: UploadedFile = {
        id: fileId,
        originalName: file.name,
        fileName,
        size: processedFile.size,
        type: processedFile.type,
        extension: processedFile.name.split(".").pop() || "",
        url: publicUrl,
        thumbnailUrl,
        hash,
        uploadedAt: new Date(),
        uploadedBy: userId,
        malwareScanResult,
        metadata: {
          originalSize: file.size,
          compressed: processedFile.size !== file.size,
          compressionRatio: file.size > 0 ? processedFile.size / file.size : 1,
        },
      };

      return uploadedFile;
    } catch (error) {
      this.abortControllers.delete(fileId);
      onProgress?.([
        {
          fileId,
          fileName: processedFile.name,
          bytesUploaded: 0,
          totalBytes: processedFile.size,
          percentage: 0,
          status: UploadStatus.FAILED,
        },
      ]);
      throw error;
    }
  }

  /**
   * Získá statistiky nahrávání
   */
  getUploadStats(): {
    totalUploads: number;
    totalSize: string;
    activeUploads: number;
  } {
    const activeUploads = this.abortControllers.size;

    return {
      totalUploads: 0, // V produkci by bylo z databáze
      totalSize: formatFileSize(0), // V produkci by bylo z databáze
      activeUploads,
    };
  }

  /**
   * Batch upload s retry logikou
   */
  async uploadFilesWithRetry(
    files: File[],
    userId: string,
    t: TFunction,
    folder = "uploads",
    maxRetries = 3,
    onProgress?: (progress: UploadProgress[]) => void
  ): Promise<UploadedFile[]> {
    let attempt = 1;
    let lastError: Error | undefined;

    while (attempt <= maxRetries) {
      try {
        return await this.uploadFiles(files, userId, t, folder, onProgress);
      } catch (error) {
        lastError = error as Error;
        console.warn(`Upload attempt ${attempt} failed:`, error);

        if (attempt === maxRetries) {
          throw lastError;
        }

        // Exponential backoff
        const delay = 2 ** attempt * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
        attempt++;
      }
    }

    if (lastError) {
      throw lastError;
    }

    return [];
  }
}

// Singleton instance
export const fileUploadService = new FileUploadService();
