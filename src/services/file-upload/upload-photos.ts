import type { TFunction } from "i18next";
import { FileUploadService } from "./file-upload-service";

/** Uploads all the photos, or throws a message the member can read. */
export async function uploadPhotos(
  files: File[],
  userId: string,
  t: TFunction
): Promise<string[]> {
  if (files.length === 0) {
    return [];
  }
  try {
    const uploaded = await new FileUploadService().uploadFiles(
      files,
      userId,
      t,
      "listings"
    );
    if (uploaded.length === files.length) {
      return uploaded.map(({ url }) => url);
    }
  } catch (error) {
    console.error("Failed to upload photos:", error);
  }
  throw new Error(
    t("listings.form.uploadError", "Failed to upload photos. Please try again.")
  );
}
