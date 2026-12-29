import { SITE } from "@/settings/app-addresses";

const PAGE = `${SITE}/app-check.html`;
const SILENT_LIMIT_MS = 20_000;
const HEIGHT = "70px";

type Answer = { check?: "token" | "interactive" | "failed"; token?: unknown };

/**
 * Turnstile runs only on the names listed for it, and the app has none. So the
 * check happens in a small page of the website, shown in the place for it.
 */
export function checkOnWebsite(
  slot: HTMLElement,
  siteKey: string
): Promise<string | undefined> {
  const frame = document.createElement("iframe");
  const { documentElement: root } = document;
  frame.src = `${PAGE}?${new URLSearchParams({
    key: siteKey,
    language: root.lang || "auto",
    theme: root.classList.contains("dark") ? "dark" : "light",
  })}`;
  frame.title = "Cloudflare Turnstile";
  frame.style.cssText = "display:block;width:100%;height:0;border:0";

  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (token?: string) => {
      clearTimeout(timer);
      window.removeEventListener("message", listen);
      frame.remove();
      resolve(token);
    };
    const listen = ({ data, origin, source }: MessageEvent<Answer | null>) => {
      if (origin !== SITE || source !== frame.contentWindow) {
        return;
      }
      if (data?.check === "interactive") {
        // A person who is solving it has all the time they need.
        clearTimeout(timer);
        frame.style.height = HEIGHT;
      } else if (data?.check === "token" && typeof data.token === "string") {
        finish(data.token);
      } else if (data?.check === "failed") {
        finish();
      }
    };
    timer = setTimeout(finish, SILENT_LIMIT_MS);
    window.addEventListener("message", listen);
    slot.append(frame);
  });
}
