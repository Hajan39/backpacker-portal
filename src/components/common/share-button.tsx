import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { analyticsService } from "@/services/analytics/analytics-service";

type ShareButtonProps = {
  title: string;
  text?: string;
  url?: string;
  /** What is being shared — used for the GA "share" event and UTM campaign. */
  contentType?: string;
  /** Id of the shared entity — used for the GA "share" event. */
  id?: string;
  className?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
};

/**
 * Tag a shared URL with UTM parameters so inbound clicks are attributed in
 * GA4 (organic user shares). The canonical/SEO URL stays clean; only the
 * copy that leaves the app carries the tags.
 */
function withUtm(rawUrl: string, medium: string, campaign: string): string {
  try {
    const u = new URL(rawUrl);
    u.searchParams.set("utm_source", "share");
    u.searchParams.set("utm_medium", medium);
    u.searchParams.set("utm_campaign", campaign);
    return u.toString();
  } catch {
    return rawUrl;
  }
}

export function ShareButton({
  title,
  text,
  url,
  contentType = "page",
  id,
  className,
  variant = "outline",
  size = "sm",
}: ShareButtonProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const baseUrl = url ?? window.location.href;
  const campaign = `share_${contentType}`;

  const track = (method: string) => {
    analyticsService.trackEvent("share", {
      method,
      content_type: contentType,
      item_id: id ?? "",
    });
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text,
          url: withUtm(baseUrl, "web_share", campaign),
        });
        track("web_share");
      } catch {
        // User cancelled or error - fall through without tracking.
      }
      return;
    }
    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(
        withUtm(baseUrl, "copy_link", campaign)
      );
      setCopied(true);
      track("copy_link");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available - ignore
    }
  };

  return (
    <Button
      className={className}
      onClick={handleShare}
      size={size}
      type="button"
      variant={variant}
    >
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
      <span className="ml-1.5">
        {copied
          ? t("ui.share.copied", "Zkopírováno!")
          : t("ui.share.share", "Sdílet")}
      </span>
    </Button>
  );
}
