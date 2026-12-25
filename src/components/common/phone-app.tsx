import { Bell, Check, Share, Smartphone, SquarePlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/common/sheet";
import { requestAuth } from "@/components/layout/auth-events";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  installApp,
  useInstallState,
} from "@/services/notifications/app-install";
import {
  enablePush,
  getPushState,
  type PushState,
} from "@/services/notifications/push-service";
import { showError } from "@/utils/toast";

const OPEN_EVENT = "phone-app:open";

export const openPhoneApp = () => window.dispatchEvent(new Event(OPEN_EVENT));

/** Opens the steps. Not shown in the app itself, there is nothing to add. */
export function PhoneAppButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  if (useInstallState() === "app") {
    return null;
  }
  return (
    <Button
      className={`h-auto min-h-11 whitespace-normal py-2 ${className ?? ""}`}
      onClick={openPhoneApp}
      type="button"
      variant="outline"
    >
      <Smartphone aria-hidden className="mr-2 size-4 shrink-0" />
      {t("install.open", "Add to your phone")}
    </Button>
  );
}

function AppleSteps() {
  const { t } = useTranslation();
  const steps = [
    {
      icon: Share,
      text: t(
        "install.apple1",
        "Tap Share. In newer versions of Safari it is under the ⋯ button."
      ),
    },
    {
      icon: SquarePlus,
      text: t("install.apple2", "Choose “Add to Home Screen”."),
    },
    {
      icon: Bell,
      text: t(
        "install.apple3",
        "Open the portal from its new icon, sign in and turn on notifications."
      ),
    },
  ];
  return (
    <ol className="space-y-3">
      {steps.map(({ icon: Icon, text }, index) => (
        <li className="flex items-center gap-3" key={text}>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
            <Icon aria-hidden className="size-5" />
          </span>
          <span className="text-foreground">
            {index + 1}. {text}
          </span>
        </li>
      ))}
    </ol>
  );
}

const Done = ({ children }: { children: string }) => (
  <p className="flex items-center gap-2 text-success">
    <Check aria-hidden className="size-5 shrink-0" />
    {children}
  </p>
);

function Steps({ close }: { close: () => void }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const install = useInstallState();
  const [push, setPush] = useState<PushState>("unavailable");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getPushState().then(setPush, () => setPush("unavailable"));
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch {
      showError(
        t("common.error", "Error"),
        t("listings.counter.failed", "That did not work. Please try again.")
      );
    } finally {
      setBusy(false);
    }
  };
  const turnOn = async () => setPush(await enablePush());
  const add = async () => {
    // Whoever adds the app is asked about notifications right away.
    if ((await installApp()) && currentUser && push === "off") {
      await turnOn();
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 pb-4">
      <p className="text-muted-foreground">
        {t(
          "install.text",
          "The portal gets its own icon and opens like an app. You don't need an app store."
        )}
      </p>
      {install === "ready" && (
        <Button
          className="h-11 w-full"
          disabled={busy}
          onClick={() => run(add)}
          type="button"
        >
          {t("install.action", "Install")}
        </Button>
      )}
      {install === "installed" && (
        <Done>{t("install.installed", "The app is installed.")}</Done>
      )}
      {install === "apple" && <AppleSteps />}
      {install === "manual" && (
        <p className="text-foreground">
          {t(
            "install.manual",
            "Open the browser menu and choose “Install app” or “Add to Home screen”."
          )}
        </p>
      )}

      {(push === "off" || push === "on" || push === "blocked") && (
        <div className="space-y-3 border-border border-t pt-5">
          <p className="text-muted-foreground text-sm">
            {t(
              "activity.push.description",
              "Get a notification when someone makes an offer or writes to you, even when the site is closed."
            )}
          </p>
          {push === "on" && (
            <Done>{t("install.notifyOn", "Notifications are on.")}</Done>
          )}
          {push === "blocked" && (
            <p className="text-foreground">
              {t(
                "activity.push.blocked",
                "Notifications are blocked in your browser settings."
              )}
            </p>
          )}
          {push === "off" && (
            <Button
              className="h-auto min-h-11 w-full whitespace-normal py-2"
              disabled={busy}
              onClick={() => {
                if (currentUser) {
                  run(turnOn);
                  return;
                }
                close();
                requestAuth({ next: "/me/notifications" });
              }}
              type="button"
              variant="outline"
            >
              {currentUser
                ? t("install.notify", "Turn on notifications")
                : t("install.signIn", "Sign in to get notifications")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Adding the site to the phone and its notifications, in one place. */
export function PhoneApp() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  return (
    <Sheet
      onOpenChange={setOpen}
      open={open}
      side="bottom"
      title={t("install.open", "Add to your phone")}
    >
      <Steps close={() => setOpen(false)} />
    </Sheet>
  );
}
