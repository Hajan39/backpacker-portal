import { phone } from "@/settings/platform";
import { supabase } from "@/settings/supabase";
import { isMadeWith } from "@/utils/push-keys";
import { isAppleMobile } from "./app-install";

const PUBLIC_KEY: string | undefined = import.meta.env.VITE_VAPID_PUBLIC_KEY;

export type PushState =
  | "unavailable"
  | "needs-home-screen"
  | "blocked"
  | "off"
  | "on";

const isSupported = (): boolean =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function getPushState(): Promise<PushState> {
  if (phone) {
    return (await phone.push()).getAppPushState();
  }
  if (!PUBLIC_KEY) {
    return "unavailable";
  }
  if (!isSupported()) {
    // Safari on iPhone offers push only to a site on the home screen.
    return isAppleMobile() ? "needs-home-screen" : "unavailable";
  }
  if (Notification.permission === "denied") {
    return "blocked";
  }
  return (await currentSubscription()) ? "on" : "off";
}

/** The reason it failed, if it did. */
async function register(): Promise<string | null> {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: PUBLIC_KEY,
  });
  const { error } = await supabase.rpc("save_push_subscription", {
    p_endpoint: subscription.endpoint,
  });
  if (error) {
    await subscription.unsubscribe();
  }
  return error?.message ?? null;
}

/**
 * The address may still belong to whoever used this browser before. It is
 * dropped then, and the second try gets a new one.
 */
async function subscribe(): Promise<void> {
  const error = (await register()) && (await register());
  if (error) {
    throw new Error(error);
  }
}

/** Call from a click: browsers only then show the permission question. */
export async function enablePush(): Promise<PushState> {
  if (phone) {
    return (await phone.push()).enableAppPush();
  }
  if ((await Notification.requestPermission()) !== "granted") {
    return getPushState();
  }
  await subscribe();
  return "on";
}

export async function disablePush(): Promise<PushState> {
  if (phone) {
    return (await phone.push()).disableAppPush();
  }
  const subscription = await currentSubscription();
  if (subscription) {
    await supabase.rpc("delete_push_subscription", {
      p_endpoint: subscription.endpoint,
    });
    await subscription.unsubscribe();
  }
  return getPushState();
}

/**
 * A browser keeps the key it subscribed with. After the pair changes nothing
 * would arrive although the switch says on, so it subscribes again.
 */
export async function renewPush(): Promise<void> {
  if (!(PUBLIC_KEY && isSupported()) || Notification.permission !== "granted") {
    return;
  }
  const made = (await currentSubscription())?.options.applicationServerKey;
  if (made && !isMadeWith(made, PUBLIC_KEY)) {
    await disablePush();
    await subscribe();
  }
}

/** On a shared device the next person must not get this member's news. */
export async function forgetPushOnSignOut(): Promise<void> {
  try {
    if (phone || isSupported()) {
      await disablePush();
    }
  } catch {
    // Signing out matters more.
  }
}
