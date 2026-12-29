import { phone } from "@/settings/platform";

/**
 * Cloudflare Turnstile, off until VITE_TURNSTILE_SITE_KEY is set. Most people
 * see nothing; a suspicious visitor gets a checkbox in `CaptchaSlot`.
 *
 * Whether a token is required is decided by Supabase, not here. A token that
 * could not be obtained is therefore no error: with the protection switched off
 * in Supabase, signing in still works.
 */
const SITE_KEY: string | undefined = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const SCRIPT =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** How long to wait for an answer that needs nothing from the visitor. */
const SILENT_LIMIT_MS = 15_000;
const FLEXIBLE_MIN_WIDTH = 300;

type Turnstile = {
  render: (
    container: HTMLElement,
    options: Record<string, unknown>
  ) => string | undefined;
  remove: (widgetId: string) => void;
};

export const isCaptchaOn = Boolean(SITE_KEY);

const turnstile = () => (window as { turnstile?: Turnstile }).turnstile;

let loading: Promise<Turnstile> | null = null;

function load(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const api = turnstile();
      if (api) {
        resolve(api);
      } else {
        reject(new Error("Turnstile did not start"));
      }
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Turnstile did not load"));
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    // The next attempt may succeed.
    loading = null;
    throw error;
  });
  return loading;
}

/** Inside the open dialog: clicks elsewhere would close it. */
const findSlot = () =>
  document.querySelector<HTMLElement>('[role="dialog"] [data-captcha]') ??
  document.querySelector<HTMLElement>("[data-captcha]");

/** A fresh token; each is good for one request only. */
export async function getCaptchaToken(): Promise<string | undefined> {
  if (!SITE_KEY) {
    return;
  }
  try {
    if (phone) {
      const { checkOnWebsite } = await phone.captcha();
      const place = findSlot();
      return place ? await checkOnWebsite(place, SITE_KEY) : undefined;
    }
    const api = await load();
    const slot = findSlot();
    if (!slot) {
      return;
    }
    // The slot itself is hidden while it is empty, and has no width.
    const width = slot.parentElement?.clientWidth ?? 0;
    return await new Promise<string | undefined>((resolve) => {
      let widgetId: string | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const finish = (token?: string) => {
        clearTimeout(timer);
        resolve(token);
        if (widgetId) {
          api.remove(widgetId);
          widgetId = undefined;
        }
      };
      timer = setTimeout(finish, SILENT_LIMIT_MS);
      widgetId = api.render(slot, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        size: width < FLEXIBLE_MIN_WIDTH ? "compact" : "flexible",
        language: document.documentElement.lang || "auto",
        "response-field": false,
        callback: finish,
        // A person who is solving it has all the time they need.
        "before-interactive-callback": () => clearTimeout(timer),
        "unsupported-callback": () => finish(),
        "error-callback": () => {
          finish();
          return true;
        },
      });
    });
  } catch (error) {
    console.warn("Captcha unavailable:", error);
    return;
  }
}
