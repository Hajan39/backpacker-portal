import { isApp, serverUrl } from "@/settings/platform";

/** Window event: the server turned the app away. */
export const SERVER_REFUSED = "server-refused";

/**
 * A request to our own server that somebody waits for. On the website it is a
 * plain fetch. The app asks from another address, and the firewall of the server
 * may answer instead of it. Such an answer cannot be read, so it looks like a
 * failed connection; when the phone is online, the app says what it probably is.
 */
export async function askServer(
  path: string,
  init: RequestInit
): Promise<Response> {
  if (!isApp) {
    return fetch(path, init);
  }
  try {
    return await fetch(serverUrl(path), init);
  } catch (error) {
    if (navigator.onLine) {
      window.dispatchEvent(new Event(SERVER_REFUSED));
    }
    throw error;
  }
}
