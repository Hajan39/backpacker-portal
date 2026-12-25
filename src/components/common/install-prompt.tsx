import { Bell, Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { openPhoneApp } from "@/components/common/phone-app";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { useInstallState } from "@/services/notifications/app-install";
import {
  enablePush,
  getPushState,
} from "@/services/notifications/push-service";
import { showError } from "@/utils/toast";

const DISMISS_KEY = "bp_pwa_dismissed";
// The app keeps the browser's storage on Android, so it has its own answer.
const DISMISS_PUSH_KEY = "bp_push_dismissed";
const DISMISS_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function recentlyDismissed(key: string): boolean {
  try {
    const ts = Number(window.localStorage.getItem(key) ?? 0);
    return ts > 0 && Date.now() - ts < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

type OfferProps = {
  icon: typeof Bell;
  title: string;
  text: string;
  action: string;
  storageKey: string;
  onAccept: () => void;
};

function Offer({
  icon: Icon,
  title,
  text,
  action,
  storageKey,
  onAccept,
}: OfferProps) {
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(() => recentlyDismissed(storageKey));

  if (hidden) {
    return null;
  }
  const dismiss = () => {
    try {
      window.localStorage.setItem(storageKey, String(Date.now()));
    } catch {
      // It will ask again next time.
    }
    setHidden(true);
  };

  return (
    <div
      className="fixed inset-x-3 bottom-[calc(var(--bottom-nav-height)+var(--apply-bar-height)+env(safe-area-inset-bottom)+0.5rem)] z-50 mx-auto max-w-md rounded-2xl border border-border bg-card p-4 shadow-lg lg:bottom-4"
      data-testid="app-offer"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
          <Icon aria-hidden="true" className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground text-sm">{title}</p>
          <p className="mt-0.5 text-muted-foreground text-xs">{text}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                dismiss();
                onAccept();
              }}
              size="sm"
              type="button"
            >
              {action}
            </Button>
            <Button onClick={dismiss} size="sm" type="button" variant="ghost">
              {t("install.dismiss", "Not now")}
            </Button>
          </div>
        </div>
        <button
          aria-label={t("install.close", "Dismiss")}
          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted"
          onClick={dismiss}
          type="button"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/**
 * Offers the app where the browser can install it, and notifications to a
 * member who already opened the app. Each can be put off for two weeks.
 */
export function InstallPrompt() {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const install = useInstallState();
  const [pushIsOff, setPushIsOff] = useState(false);
  const memberInApp = install === "app" && Boolean(currentUser);

  useEffect(() => {
    if (memberInApp) {
      getPushState().then(
        (state) => setPushIsOff(state === "off"),
        () => setPushIsOff(false)
      );
    }
  }, [memberInApp]);

  if (install === "ready") {
    return (
      <Offer
        action={t("install.action", "Install")}
        icon={Download}
        key="app"
        onAccept={openPhoneApp}
        storageKey={DISMISS_KEY}
        text={t(
          "install.subtitle",
          "Add it to your home screen for quick access on the road."
        )}
        title={t("install.title", "Install Backpacker Portal")}
      />
    );
  }
  if (memberInApp && pushIsOff) {
    return (
      <Offer
        action={t("install.notify", "Turn on notifications")}
        icon={Bell}
        key="push"
        onAccept={() =>
          enablePush().catch(() =>
            showError(
              t("common.error", "Error"),
              t(
                "listings.counter.failed",
                "That did not work. Please try again."
              )
            )
          )
        }
        storageKey={DISMISS_PUSH_KEY}
        text={t(
          "activity.push.description",
          "Get a notification when someone makes an offer or writes to you, even when the site is closed."
        )}
        title={t("activity.push.title", "Notifications on this device")}
      />
    );
  }
  return null;
}
