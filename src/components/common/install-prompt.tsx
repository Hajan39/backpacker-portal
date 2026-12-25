import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { analyticsService } from "@/services/analytics/analytics-service";

// `beforeinstallprompt` is not in the standard DOM lib types.
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "bp_pwa_dismissed";
const DISMISS_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function recentlyDismissed(): boolean {
  try {
    const ts = Number(window.localStorage.getItem(DISMISS_KEY) ?? 0);
    return ts > 0 && Date.now() - ts < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

function isStandalone(): boolean {
  try {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      // iOS Safari
      (navigator as unknown as { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

/**
 * Lightweight, dismissible "install this app" prompt. Appears only when the
 * browser fires `beforeinstallprompt` (installable, not already installed) and
 * the user hasn't dismissed it recently. Encourages return visits.
 */
export function InstallPrompt() {
  const { t } = useTranslation();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) {
      return;
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      analyticsService.trackEvent("pwa_install", { outcome: "installed" });
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    setDeferred(null);
  };

  const install = async () => {
    if (!deferred) {
      return;
    }
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    analyticsService.trackEvent("pwa_install", { outcome });
    setDeferred(null);
  };

  if (!deferred) {
    return null;
  }

  return (
    <div className="fixed inset-x-3 bottom-[calc(var(--bottom-nav-height)+var(--apply-bar-height)+env(safe-area-inset-bottom)+0.5rem)] z-50 mx-auto max-w-md rounded-2xl border border-border bg-card p-4 shadow-lg lg:bottom-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
          <Download className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground text-sm">
            {t("install.title", "Install Backpacker Portal")}
          </p>
          <p className="mt-0.5 text-muted-foreground text-xs">
            {t(
              "install.subtitle",
              "Add it to your home screen for quick access on the road."
            )}
          </p>
          <div className="mt-3 flex gap-2">
            <Button onClick={install} size="sm" type="button">
              {t("install.action", "Install")}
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
