import { STAY_BUCKET, uploadStayPhoto } from "@/services/photos-service";
import { SentryUtils } from "@/settings/sentry";
import { supabase } from "@/settings/supabase";

const PAGE = 1000;
/** Younger files may belong to a form that is being sent in another tab. */
const GRACE_MS = 86_400_000;

/**
 * The addresses of the photos in their order, with the new ones stored. What is in
 * `stored` is not sent again when the member tries once more.
 */
export function storePhotos(
  photos: (string | File)[],
  stored: Map<File, string>
): Promise<string[]> {
  return Promise.all(
    photos.map(async (photo) => {
      if (typeof photo === "string") {
        return photo;
      }
      const url = stored.get(photo) ?? (await uploadStayPhoto(photo));
      stored.set(photo, url);
      return url;
    })
  );
}

const nameOf = (url: string) => url.slice(url.lastIndexOf("/") + 1);

async function removeUnused(userId: string, dropped: string[]) {
  const bucket = supabase.storage.from(STAY_BUCKET);
  // The storage lists only the files of the member.
  const files = await bucket.list("", { limit: PAGE });
  if (files.error) {
    throw files.error;
  }
  if (files.data.length === 0) {
    return;
  }
  const offers = await supabase
    .from("stay_offers")
    .select("photos")
    .eq("owner_id", userId);
  if (offers.error) {
    throw offers.error;
  }
  const used = new Set(offers.data.flatMap(({ photos }) => photos.map(nameOf)));
  const gone = new Set(dropped.map(nameOf));
  const old = Date.now() - GRACE_MS;
  const unused = files.data
    .filter(
      ({ name, created_at }) =>
        !used.has(name) &&
        (gone.has(name) || (created_at && Date.parse(created_at) < old))
    )
    .map(({ name }) => name);
  if (unused.length > 0) {
    const { error } = await bucket.remove(unused);
    if (error) {
      throw error;
    }
  }
}

/**
 * Deletes the files no offer of the member shows: those just taken off, and what an
 * earlier attempt left behind. When it fails, the next one finds them.
 */
export const tidyStayPhotos = (userId: string, dropped: string[]) =>
  removeUnused(userId, dropped).catch((error: Error) => {
    SentryUtils.captureException(error);
  });
