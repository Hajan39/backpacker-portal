import { redraw } from "@/services/photos-service";
import { supabase } from "@/settings/supabase";

export type PhotoStage = "handover" | "return";
export type RentalPhoto = {
  path: string;
  stage: PhotoStage;
  uploaderId: string;
  url: string;
};

const BUCKET = "rental-photos";
const LINK_SECONDS = 300;
const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const NAME = new RegExp(`^(handover|return)-(${UUID})-${UUID}\\.jpg$`);

const files = () => supabase.storage.from(BUCKET);

/** The bucket is private: every look needs a link, and it soon expires. */
export async function getRentalPhotos(
  rentalId: string
): Promise<RentalPhoto[]> {
  const { data, error } = await files().list(rentalId, {
    sortBy: { column: "created_at", order: "asc" },
  });
  if (error) {
    throw error;
  }
  const photos = data.flatMap(({ name }) => {
    const parts = NAME.exec(name);
    return parts
      ? [
          {
            path: `${rentalId}/${name}`,
            stage: parts[1] as PhotoStage,
            uploaderId: parts[2],
          },
        ]
      : [];
  });
  if (photos.length === 0) {
    return [];
  }
  const links = await files().createSignedUrls(
    photos.map(({ path }) => path),
    LINK_SECONDS
  );
  if (links.error) {
    throw links.error;
  }
  const urls = new Map(links.data.map((link) => [link.path, link.signedUrl]));
  return photos.flatMap((photo) => {
    const url = urls.get(photo.path);
    return url ? [{ ...photo, url }] : [];
  });
}

/**
 * Drawing the photo again proves that it is one, whatever the file is called,
 * and drops the place where it was taken.
 */
export async function addRentalPhoto(
  rentalId: string,
  stage: PhotoStage,
  userId: string,
  file: File
): Promise<void> {
  const photo = await redraw(file);
  const { error } = await files().upload(
    `${rentalId}/${stage}-${userId}-${crypto.randomUUID()}.jpg`,
    photo,
    { contentType: "image/jpeg", cacheControl: "300" }
  );
  if (error) {
    throw error;
  }
}

export async function deleteRentalPhotos(paths: string[]): Promise<void> {
  if (paths.length === 0) {
    return;
  }
  const { data, error } = await files().remove(paths);
  if (error || data.length !== paths.length) {
    throw error ?? new Error("Some photos could not be deleted");
  }
}

/** Before the account goes: afterwards nobody may delete them. */
export async function deleteMyRentalPhotos(userId: string): Promise<void> {
  const { data: rentals, error } = await supabase
    .from("rentals")
    .select("id, status")
    .or(`owner_id.eq.${userId},borrower_id.eq.${userId}`);
  if (error) {
    throw error;
  }
  if (
    rentals.some(({ status }) => status === "active" || status === "returned")
  ) {
    throw new Error("rental_open");
  }
  for (const { id } of rentals) {
    const { data, error: listError } = await files().list(id);
    if (listError) {
      throw listError;
    }
    await deleteRentalPhotos(
      data
        .filter(({ name }) => NAME.exec(name)?.[2] === userId)
        .map(({ name }) => `${id}/${name}`)
    );
  }
}
