import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { SystemBars, SystemBarsStyle } from "@capacitor/core";
import { Keyboard } from "@capacitor/keyboard";
import { PushNotifications } from "@capacitor/push-notifications";
import { SplashScreen } from "@capacitor/splash-screen";
import type { AnyRouter } from "@tanstack/react-router";
import { takeGoogleStart } from "@/services/auth/google-start";
import { platform } from "@/settings/platform";
import { supabase } from "@/settings/supabase";
import { backStep, closeWhatIsOpen, isSomethingOpen } from "./back";
import { readOpenedLink, readTappedLink } from "./links";
import { refreshAppPush } from "./push";
import "./app.css";

const CALLBACK = "/auth/callback";

/** For calls whose failure changes nothing for the member. */
const ignore = (): null => null;

/** The bars of the phone follow the colours chosen on the site. */
function followTheme(): void {
  const { documentElement: root } = document;
  const apply = () =>
    SystemBars.setStyle({
      style: root.classList.contains("dark")
        ? SystemBarsStyle.Dark
        : SystemBarsStyle.Light,
    }).catch(ignore);
  new MutationObserver(apply).observe(root, { attributeFilter: ["class"] });
  apply();
}

function followKeyboard(): void {
  const { documentElement: root } = document;
  Keyboard.addListener("keyboardWillShow", () => {
    root.toggleAttribute("data-keyboard", true);
  });
  Keyboard.addListener("keyboardWillHide", () => {
    root.toggleAttribute("data-keyboard", false);
  });
  if (platform() === "ios") {
    // The bar with "Done" is the only way to close a keyboard of numbers.
    Keyboard.setAccessoryBarVisible({ isVisible: true }).catch(ignore);
  }
}

async function openPage(router: AnyRouter, path: string): Promise<void> {
  const { pathname } = new URL(path, window.location.origin);
  if (pathname === window.location.pathname) {
    // These pages read their address once, when they appear.
    router.history.replace("/");
    await router.load();
  }
  router.history.push(path);
}

/** Back from Google, in the browser of the phone. */
async function finishGoogle(
  router: AnyRouter,
  code: string | null
): Promise<void> {
  // Android closes it by itself and knows no such call.
  await Browser.close().catch(ignore);
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : { error: true };
  if (!error) {
    await openPage(router, CALLBACK);
  } else if (takeGoogleStart()) {
    // Nobody here asked for anything else that comes this way.
    await openPage(router, `${CALLBACK}?error=google`);
  }
}

async function openLink(router: AnyRouter, address: string): Promise<void> {
  const link = readOpenedLink(address);
  if (link?.kind === "google") {
    await finishGoogle(router, link.code);
  } else if (link) {
    await openPage(router, link.path);
  }
}

function openLinks(router: AnyRouter): void {
  let last = "";
  const open = (address: string | undefined) => {
    // An iPhone tells about the link that started the app twice.
    if (address && address !== last) {
      last = address;
      openLink(router, address).catch((error: unknown) => {
        console.error("The link could not be opened:", error);
      });
      setTimeout(() => {
        last = "";
      }, 5000);
    }
  };
  App.addListener("appUrlOpen", ({ url }) => open(url));
  const [visit] = performance.getEntriesByType("navigation");
  // After a reload the phone would repeat the link of the start.
  if ((visit as PerformanceNavigationTiming | undefined)?.type !== "reload") {
    App.getLaunchUrl().then((launch) => open(launch?.url), ignore);
  }
}

/** Plain links on the site lead to pages of the app or out of it. */
function followTaps(router: AnyRouter): void {
  document.addEventListener("click", (event) => {
    const link =
      event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (event.defaultPrevented || !(link instanceof HTMLAnchorElement)) {
      return;
    }
    const to = readTappedLink(link.href, window.location.href);
    if (!to) {
      return;
    }
    event.preventDefault();
    if ("page" in to) {
      router.history.push(to.page);
    } else {
      Browser.open({ url: to.website }).catch(ignore);
    }
  });
}

function followBackButton(router: AnyRouter): void {
  App.addListener("backButton", ({ canGoBack }) => {
    const step = backStep({
      somethingOpen: isSomethingOpen(),
      canGoBack,
      path: window.location.pathname,
    });
    if (step === "close") {
      closeWhatIsOpen();
    } else if (step === "back") {
      router.history.back();
    } else if (step === "home") {
      router.history.replace("/");
    } else {
      App.minimizeApp();
    }
  });
}

/** Everything the phone tells the app. Called once, when the page starts. */
export function startApp(router: AnyRouter): void {
  document.documentElement.dataset.app = platform();
  followTheme();
  followKeyboard();
  openLinks(router);
  followTaps(router);
  followBackButton(router);
  // The notification says nothing about what happened, the list does.
  PushNotifications.addListener("pushNotificationActionPerformed", () =>
    router.history.push("/me/notifications")
  );
  router
    .load()
    .catch(ignore)
    .finally(() => SplashScreen.hide().catch(ignore));
  refreshAppPush().catch((error: unknown) => {
    console.warn("The notifications could not be renewed:", error);
  });
}
