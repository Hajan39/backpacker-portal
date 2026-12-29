import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch } from "@/components/ui/switch";
import { usePushTexts } from "@/hooks/use-push-texts";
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
  const texts = usePushTexts();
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
      showError(t("error.pushFailed"));
    } finally {
      setBusy(false);
    }
  };

  const hint = {
    "needs-home-screen": t(
      "activity.push.iosHint",
      "On an iPhone, first add the site to your home screen."
    ),
    blocked: texts.blocked,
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
          {hint ?? texts.description}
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
