import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { AdText, RunningAd } from "@/services/ads/ads-service";

type AdCardProps = {
  ad: Pick<RunningAd, "advertiser" | "kind" | "url">;
  text: AdText;
  /** Of the text, which may differ from the language of the page. */
  language: string;
  onOpen?: () => void;
};

/** Never without the label, whose advert it is and what we get for it. */
export function AdCard({ ad, text, language, onOpen }: AdCardProps) {
  const { t } = useTranslation();
  const { advertiser, kind, url } = ad;
  return (
    <Card
      aria-label={t("ads.label")}
      className="gap-2 p-4 sm:p-5"
      data-testid="ad"
      role="complementary"
    >
      <p className="wrap-anywhere text-muted-foreground text-sm">
        <span className="font-semibold">{t("ads.label")}</span> · {advertiser}
      </p>
      <div className="wrap-anywhere space-y-1 text-foreground" lang={language}>
        <p className="font-semibold text-lg">{text.title}</p>
        <p>{text.text}</p>
      </div>
      <Button
        asChild
        className="h-auto min-h-11 max-w-full self-start whitespace-normal"
        variant="outline"
      >
        <a
          href={url}
          lang={language}
          onClick={onOpen}
          rel="sponsored noopener noreferrer"
          target="_blank"
        >
          {text.button}
        </a>
      </Button>
      <p className="text-muted-foreground text-sm">{t(`ads.${kind}`)}</p>
    </Card>
  );
}
