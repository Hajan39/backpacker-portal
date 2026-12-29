import { registerPlugin } from "@capacitor/core";

/**
 * Our own part of the two projects: PortalNativePlugin in android/ and ios/.
 * `forgetPushToken` is for the iPhone only; on Android the push plugin does it.
 */
export const PortalNative = registerPlugin<{
  print: () => Promise<void>;
  forgetPushToken: () => Promise<void>;
}>("PortalNative");
