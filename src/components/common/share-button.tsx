import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

type ShareButtonProps = {
  title: string;
  text?: string;
  url?: string;
  className?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
};

export function ShareButton({
  title,
  text,
  url,
  className,
  variant = "outline",
  size = "sm",
}: ShareButtonProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const shareUrl = url ?? window.location.href;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
      } catch {
        // User cancelled or error - fall through to clipboard
      }
      return;
    }
    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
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
