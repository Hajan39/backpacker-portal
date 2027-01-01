import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ServiceIcon } from "@/components/user/service-icon";
import {
  LINK_SERVICES,
  type LinkService,
  type MemberLinks,
  serviceName,
} from "@/utils/social-link";

const EXAMPLES: Record<LinkService, string> = {
  website: "https://example.com",
  instagram: "@alex",
  facebook: "facebook.com/alex",
  youtube: "@alex",
  tiktok: "@alex",
  linkedin: "linkedin.com/in/alex",
};

type MemberLinksFieldsProps = {
  value: MemberLinks;
  /** Fields whose text leads nowhere. */
  wrong: LinkService[];
  onChange: (value: MemberLinks) => void;
};

/** The links of a member, in the profile and under the form for a story. */
export function MemberLinksFields({
  value,
  wrong,
  onChange,
}: MemberLinksFieldsProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="space-y-4">
      {LINK_SERVICES.map((service) => {
        const isWrong = wrong.includes(service);
        const field = `${id}-${service}`;
        return (
          <div className="space-y-1.5" key={service}>
            <Label
              className="gap-2"
              help={service === "website" ? "profile.website" : "profile.link"}
              htmlFor={field}
            >
              <ServiceIcon service={service} />
              {service === "website"
                ? t("memberLinks.website")
                : serviceName(service)}
            </Label>
            <Input
              aria-describedby={isWrong ? `${field}-error` : undefined}
              aria-invalid={isWrong || undefined}
              autoCapitalize="none"
              autoComplete="off"
              id={field}
              inputMode="url"
              maxLength={200}
              onChange={(event) =>
                onChange({ ...value, [service]: event.target.value })
              }
              placeholder={EXAMPLES[service]}
              spellCheck={false}
              value={value[service] ?? ""}
            />
            {isWrong && (
              <p className="text-danger text-sm" id={`${field}-error`}>
                {t(
                  service === "website"
                    ? "memberLinks.wrongWebsite"
                    : "memberLinks.wrong"
                )}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
