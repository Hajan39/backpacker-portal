import { supabase } from "@/settings/supabase";

/** Naming the types makes an iPhone hand over a JPEG instead of a HEIC. */
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp,image/gif";

const BUCKET = "profiles";
const MAX_SIDE = 1600;
const QUALITY = 0.82;

/**
 * A photo from a phone has megabytes to spare and often the place where it was
 * taken. Drawing it again leaves only the picture, at a size the site uses.
 */
export async function redraw(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The browser cannot draw the photo");
  }
  // JPEG has no transparency; without this it would turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("The photo is not usable")),
      "image/jpeg",
      QUALITY
    )
  );
}

/** Stores a photo and returns its public address. */
export async function uploadPhoto(file: File, userId: string): Promise<string> {
  const photo = await redraw(file);
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const bucket = supabase.storage.from(BUCKET);
  const { error } = await bucket.upload(path, photo, {
    cacheControl: "31536000",
    contentType: "image/jpeg",
  });
  if (error) {
    throw new Error(`Failed to upload the photo: ${error.message}`);
  }
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** All or nothing, so that no photo goes missing without a word. */
export function uploadPhotos(files: File[], userId: string): Promise<string[]> {
  return Promise.all(files.map((file) => uploadPhoto(file, userId)));
}
