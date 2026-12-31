import { STAY_BUCKET, uploadStayPhoto } from "@/services/photos-service";
import { SentryUtils } from "@/settings/sentry";
import { supabase } from "@/settings/supabase";

/** The most the storage lists or deletes, and the database returns, at once. */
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

/** All files of the member: the storage lists no others, a page at a time. */
async function myFiles() {
  const files: { name: string; created_at?: string | null }[] = [];
  for (;;) {
    const { data, error } = await supabase.storage
      .from(STAY_BUCKET)
      .list("", { limit: PAGE, offset: files.length });
    if (error) {
      throw error;
    }
    files.push(...data);
    if (data.length < PAGE) {
      return files;
    }
  }
}

async function removeUnused(userId: string, dropped: string[]) {
  // Read to the end before anything is deleted, or the pages would move.
  const files = await myFiles();
  if (files.length === 0) {
    return;
  }
  const offers = await supabase
    .from("stay_offers")
    .select("photos")
    .eq("owner_id", userId);
  if (offers.error) {
    throw offers.error;
  }
  // The database answers with as many rows at most. The photos of an offer that was
  // not read would look unused.
  if (offers.data.length >= PAGE) {
    throw new Error("Too many offers to tell which photos are unused");
  }
  const used = new Set(offers.data.flatMap(({ photos }) => photos.map(nameOf)));
  const gone = new Set(dropped.map(nameOf));
  const old = Date.now() - GRACE_MS;
  const unused = files
    .filter(
      ({ name, created_at }) =>
        !used.has(name) &&
        (gone.has(name) || (created_at && Date.parse(created_at) < old))
    )
    .map(({ name }) => name);
  for (let from = 0; from < unused.length; from += PAGE) {
    const { error } = await supabase.storage
      .from(STAY_BUCKET)
      .remove(unused.slice(from, from + PAGE));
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
