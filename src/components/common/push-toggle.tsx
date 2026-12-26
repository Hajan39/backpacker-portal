import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch } from "@/components/ui/switch";
import {
  disablePush,
  enablePush,
  getPushState,
  type PushState,
} from "@/services/notifications/push-service";
import { showError } from "@/utils/toast";

/** Push on this device. Renders nothing where push cannot work. */
export function PushToggle({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const [state, setState] = useState<PushState>("unavailable");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getPushState().then(setState, () => setState("unavailable"));
  }, []);

  if (state === "unavailable") {
    return null;
  }

  const change = async () => {
    setBusy(true);
    try {
      setState(await (state === "on" ? disablePush() : enablePush()));
    } catch {
      showError(
        t("common.error", "Error"),
        t("listings.counter.failed", "That did not work. Please try again.")
      );
    } finally {
      setBusy(false);
    }
  };

  const hint = {
    "needs-home-screen": t(
      "activity.push.iosHint",
      "On an iPhone, first add the site to your home screen."
    ),
    blocked: t(
      "activity.push.blocked",
      "Notifications are blocked in your browser settings."
    ),
    off: null,
    on: null,
  }[state];

  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <div>
        <h3 className="font-medium text-foreground">
          {t("activity.push.title", "Notifications on this device")}
        </h3>
        <p className="text-muted-foreground text-sm">
          {hint ??
            t(
              "activity.push.description",
              "Get a notification when someone makes an offer or writes to you, even when the site is closed."
            )}
        </p>
      </div>
      {!hint && (
        <Switch
          aria-label={t("activity.push.title", "Notifications on this device")}
          checked={state === "on"}
          disabled={busy}
          onCheckedChange={change}
        />
      )}
    </div>
  );
}
