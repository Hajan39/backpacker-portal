import { useSyncExternalStore } from "react";

/** The same border as the `sm:` classes. */
const PHONE = "(max-width: 639.98px)";

const subscribe = (changed: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** For what a phone needs built differently; for sizes use classes. */
export const useIsPhone = (): boolean =>
  useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches);
