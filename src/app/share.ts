import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

export async function sharePage(page: {
  title: string;
  text?: string;
  url: string;
}): Promise<void> {
  await Share.share(page);
}

/** A WebView downloads nothing, so the member chooses where the file goes. */
export async function shareTextFile(name: string, blob: Blob): Promise<void> {
  const file = { path: name, directory: Directory.Cache };
  const { uri } = await Filesystem.writeFile({
    ...file,
    data: await blob.text(),
    encoding: Encoding.UTF8,
  });
  try {
    await Share.share({ title: name, files: [uri] });
  } catch (error) {
    // Closing the menu of the phone is an answer, not a failure.
    if (!String(error).toLowerCase().includes("cancel")) {
      throw error;
    }
  }
}
