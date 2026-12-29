import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import i18n from "i18next";
import type { PushState } from "@/services/notifications/push-service";
import { platform } from "@/settings/platform";
import { supabase } from "@/settings/supabase";
import { PortalNative } from "./portal-native";

/** Listed in src/settings/browser-storage.ts. */
const KEY = "bp_app_push";
/** The channel in api/_push-app.ts and in the manifest of Android. */
const CHANNEL = "activity";
const REGISTER_MS = 20_000;

/**
 * The phones this app was built for with the settings of Firebase. Without them
 * asking for a token would close the app, so it says that push is unavailable.
 */
const isReady = (): boolean =>
  (import.meta.env.VITE_APP_PUSH ?? "").split(",").includes(platform()) &&
  Capacitor.isPluginAvailable("PushNotifications");

const saved = (): string | null => localStorage.getItem(KEY);

export async function getAppPushState(): Promise<PushState> {
  if (!isReady()) {
    return "unavailable";
  }
  const { receive } = await PushNotifications.checkPermissions();
  if (receive === "denied") {
    return "blocked";
  }
  return receive === "granted" && saved() ? "on" : "off";
}

/** Asks Firebase for the address of this app on this phone. */
async function requestToken(): Promise<string> {
  const { promise, resolve, reject } = Promise.withResolvers<string>();
  const listeners = await Promise.all([
    PushNotifications.addListener("registration", ({ value }) =>
      resolve(value)
    ),
    PushNotifications.addListener("registrationError", ({ error }) =>
      reject(new Error(error))
    ),
  ]);
  const timer = setTimeout(
    () => reject(new Error("No answer from Firebase")),
    REGISTER_MS
  );
  try {
    await PushNotifications.register();
    return await promise;
  } finally {
    clearTimeout(timer);
    for (const listener of listeners) {
      listener.remove();
    }
  }
}

/** The next token has to be a new one, or it would lead to the last member. */
async function dropToken(): Promise<void> {
  if (platform() === "ios") {
    await PortalNative.forgetPushToken();
  }
  await PushNotifications.unregister();
}

/** The reason it failed, if it did. */
async function saveToken(token: string): Promise<string | null> {
  const { error } = await supabase.rpc("save_push_token", {
    p_token: token,
    p_kind: platform(),
  });
  if (error) {
    return error.message;
  }
  localStorage.setItem(KEY, token);
  return null;
}

const removeToken = (token: string) =>
  supabase.rpc("delete_push_subscription", { p_endpoint: token });

/** The phone asks the member here, and never sooner. */
export async function enableAppPush(): Promise<PushState> {
  if ((await PushNotifications.requestPermissions()).receive !== "granted") {
    return getAppPushState();
  }
  if (platform() === "android") {
    await PushNotifications.createChannel({
      id: CHANNEL,
      name: i18n.t("common.notifications.title"),
      importance: 4,
    });
  }
  // As on the website: the token may still belong to whoever used this phone
  // before. It is dropped then, and the second try gets a new one.
  if (await saveToken(await requestToken())) {
    await dropToken();
    const error = await saveToken(await requestToken());
    if (error) {
      throw new Error(error);
    }
  }
  return "on";
}

export async function disableAppPush(): Promise<PushState> {
  const token = saved();
  if (token) {
    localStorage.removeItem(KEY);
    try {
      await removeToken(token);
    } finally {
      // Even when the server could not be reached: a token that is gone from the
      // phone brings nothing, and the server forgets it with the next attempt.
      await dropToken();
    }
  }
  return getAppPushState();
}

/** Firebase changes tokens now and then. Asked once at every start. */
export async function refreshAppPush(): Promise<void> {
  const old = saved();
  const { data } = await supabase.auth.getSession();
  if (!(old && data.session) || (await getAppPushState()) !== "on") {
    return;
  }
  const token = await requestToken();
  if (token !== old && !(await saveToken(token))) {
    await removeToken(old);
  }
}
