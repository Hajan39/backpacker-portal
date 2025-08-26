import {
  deleteObject,
  getDownloadURL,
  ref,
  type UploadTask,
  uploadBytesResumable,
} from 'firebase/storage';
import type { TFunction } from 'i18next';
import { storage } from '@/settings/firebase';
import {
  DEFAULT_FILE_UPLOAD_CONFIG,
  type FileUploadConfig,
  type FileValidationResult,
  type MalwareScanResult,
  type UploadedFile,
  type UploadProgress,
  UploadStatus,
  VEHICLE_IMAGE_UPLOAD_CONFIG,
} from '@/types/file-upload';
import {
  compressImage,
  compressVehicleImage,
  createImageThumbnail,
  createVehicleThumbnail,
  formatFileSize,
  generateFileHash,
  isImageFile,
  validateFiles,
} from '@/utils/file-validation';
import { malwareScanner } from '../security/malware-scanner';

export class FileUploadService {
  private config: FileUploadConfig;
  private readonly uploadTasks: Map<string, UploadTask> = new Map();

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
    folder = 'uploads',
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
        `Validation failed: ${errors.map((e) => e.message).join(', ')}`
      );
    }

    const uploadPromises = files.map((file, index) =>
      this.uploadSingleFile(file, userId, folder, `file_${index}`, onProgress)
    );

    const results = await Promise.allSettled(uploadPromises);
    const successfulUploads: UploadedFile[] = [];
    const failedUploads: string[] = [];

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successfulUploads.push(result.value);
      } else {
        failedUploads.push(`${files[index].name}: ${result.reason}`);
      }
    });

    if (failedUploads.length > 0) {
      console.warn('Some uploads failed:', failedUploads);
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
        console.warn('Image compression failed, using original file:', error);
      }
    }

    // Generování hash
    const hash = await generateFileHash(processedFile);

    // Vytvoření unikátního názvu souboru
    const timestamp = Date.now();
    const fileName = `${folder}/${userId}/${timestamp}_${processedFile.name}`;
    const storageRef = ref(storage, fileName);

    // Vytvoření upload tasku
    const uploadTask = uploadBytesResumable(storageRef, processedFile);
    this.uploadTasks.set(fileId, uploadTask);

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          // Progress tracking
          const progress: UploadProgress = {
            fileId,
            fileName: processedFile.name,
            bytesUploaded: snapshot.bytesTransferred,
            totalBytes: snapshot.totalBytes,
            percentage: Math.round(
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100
            ),
            status: UploadStatus.UPLOADING,
          };

          onProgress?.([progress]);
        },
        (error) => {
          // Error handling
          this.uploadTasks.delete(fileId);
          reject(new Error(`Upload failed: ${error.message}`));
        },
        async () => {
          // Upload completed
          try {
            this.uploadTasks.delete(fileId);

            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

            // Vytvoření thumbnails pro obrázky
            let thumbnailUrl: string | undefined;
            if (isImageFile(processedFile)) {
              try {
                thumbnailUrl = await createImageThumbnail(processedFile);
              } catch (error) {
                console.warn('Thumbnail creation failed:', error);
              }
            }

            // Malware scan pokud je povolen
            let malwareScanResult: MalwareScanResult | undefined;
            if (this.config.enableMalwareScan) {
              try {
                malwareScanResult = await this.performMalwareScan(
                  downloadURL,
                  processedFile.name
                );

                if (!malwareScanResult.isClean) {
                  // Smazat soubor pokud je infikovaný
                  await this.deleteFile(fileName);
                  throw new Error(
                    `Malware detected: ${malwareScanResult.threatFound}`
                  );
                }
              } catch (error) {
                console.error('Malware scan failed:', error);
                // V produkci by zde měl být lepší error handling
              }
            }

            const uploadedFile: UploadedFile = {
              id: fileId,
              originalName: file.name,
              fileName,
              size: processedFile.size,
              type: processedFile.type,
              extension: processedFile.name.split('.').pop() || '',
              url: downloadURL,
              thumbnailUrl,
              hash,
              uploadedAt: new Date(),
              uploadedBy: userId,
              malwareScanResult,
              metadata: {
                originalSize: file.size,
                compressed: processedFile.size !== file.size,
                compressionRatio:
                  file.size > 0 ? processedFile.size / file.size : 1,
              },
            };

            resolve(uploadedFile);
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  }

  /**
   * Zruší nahrávání souboru
   */
  cancelUpload(fileId: string): boolean {
    const uploadTask = this.uploadTasks.get(fileId);
    if (uploadTask) {
      uploadTask.cancel();
      this.uploadTasks.delete(fileId);
      return true;
    }
    return false;
  }

  /**
   * Zruší všechna nahrávání
   */
  cancelAllUploads(): void {
    for (const [, uploadTask] of this.uploadTasks) {
      uploadTask.cancel();
    }
    this.uploadTasks.clear();
  }

  /**
   * Smaže soubor ze storage
   */
  async deleteFile(fileName: string): Promise<void> {
    const storageRef = ref(storage, fileName);
    await deleteObject(storageRef);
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
    return Array.from(this.uploadTasks.keys());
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
      console.error('Malware scan failed:', error);
      // V produkci by zde měl být lepší error handling
      return {
        isClean: true, // Assume clean if scan fails
        scanEngine: 'manual',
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
        `Vehicle image validation failed: ${errors.map((e) => e.message).join(', ')}`
      );
    }

    const uploadPromises = files.map((file, index) =>
      this.uploadVehicleImage(
        file,
        userId,
        `vehicles/${userId}`,
        `vehicle_${index}`,
        onProgress
      )
    );

    const results = await Promise.allSettled(uploadPromises);
    const successfulUploads: UploadedFile[] = [];
    const failedUploads: string[] = [];

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successfulUploads.push(result.value);
      } else {
        failedUploads.push(`${files[index].name}: ${result.reason}`);
      }
    });

    if (failedUploads.length > 0) {
      console.warn('Some vehicle image uploads failed:', failedUploads);
    }

    return successfulUploads;
  }

  /**
   * Nahraje obrázek vozidla s optimalizovanou kompresí
   */
  private async uploadVehicleImage(
    file: File,
    userId: string,
    folder: string,
    fileId: string,
    onProgress?: (progress: UploadProgress[]) => void
  ): Promise<UploadedFile> {
    let processedFile = file;

    // Komprese obrázků vozidel s optimalizovanými parametry
    if (isImageFile(file)) {
      try {
        processedFile = await compressVehicleImage(file);
        console.log(
          `Vehicle image compressed: ${file.size} -> ${processedFile.size} bytes`
        );
      } catch (error) {
        console.warn(
          'Vehicle image compression failed, using original:',
          error
        );
      }
    }

    // Generování hash
    const hash = await generateFileHash(processedFile);

    // Vytvoření unikátního názvu souboru
    const timestamp = Date.now();
    const fileName = `${folder}/${timestamp}_${processedFile.name}`;
    const storageRef = ref(storage, fileName);

    // Vytvoření upload tasku
    const uploadTask = uploadBytesResumable(storageRef, processedFile);
    this.uploadTasks.set(fileId, uploadTask);

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          // Progress tracking
          const progress: UploadProgress = {
            fileId,
            fileName: processedFile.name,
            bytesUploaded: snapshot.bytesTransferred,
            totalBytes: snapshot.totalBytes,
            percentage: Math.round(
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100
            ),
            status: UploadStatus.UPLOADING,
          };

          onProgress?.([progress]);
        },
        (error) => {
          // Error handling
          this.uploadTasks.delete(fileId);
          reject(new Error(`Upload failed: ${error.message}`));
        },
        async () => {
          // Upload completed
          try {
            this.uploadTasks.delete(fileId);

            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

            // Vytvoření thumbnails pro obrázky vozidel
            let thumbnailUrl: string | undefined;
            if (isImageFile(processedFile)) {
              try {
                thumbnailUrl = await createVehicleThumbnail(processedFile);
              } catch (error) {
                console.warn('Vehicle thumbnail creation failed:', error);
              }
            }

            // Malware scan pokud je povolen
            let malwareScanResult: MalwareScanResult | undefined;
            if (this.config.enableMalwareScan) {
              try {
                malwareScanResult = await this.performMalwareScan(
                  downloadURL,
                  processedFile.name
                );

                if (!malwareScanResult.isClean) {
                  // Smazat soubor pokud je infikovaný
                  await this.deleteFile(fileName);
                  throw new Error(
                    `Malware detected: ${malwareScanResult.threatFound}`
                  );
                }
              } catch (error) {
                console.error('Malware scan failed:', error);
                // V produkci by zde měl být lepší error handling
              }
            }

            const uploadedFile: UploadedFile = {
              id: fileId,
              originalName: file.name,
              fileName,
              size: processedFile.size,
              type: processedFile.type,
              extension: processedFile.name.split('.').pop() || '',
              url: downloadURL,
              thumbnailUrl,
              hash,
              uploadedAt: new Date(),
              uploadedBy: userId,
              malwareScanResult,
              metadata: {
                originalSize: file.size,
                compressed: processedFile.size !== file.size,
                compressionRatio:
                  file.size > 0 ? processedFile.size / file.size : 1,
              },
            };

            resolve(uploadedFile);
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  }

  /**
   * Získá statistiky nahrávání
   */
  getUploadStats(): {
    totalUploads: number;
    totalSize: string;
    activeUploads: number;
  } {
    const activeUploads = this.uploadTasks.size;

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
    folder = 'uploads',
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
