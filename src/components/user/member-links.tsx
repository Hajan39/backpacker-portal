import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  type MemberLinks as Links,
  serviceName,
  shownLinks,
} from "@/utils/social-link";
import { ServiceIcon } from "./service-icon";

/** Where else to find a member. Nothing when they filled in nothing. */
export function MemberLinks({
  links,
  className,
}: {
  links: Links | null | undefined;
  className?: string;
}) {
  const { t } = useTranslation();
  const shown = shownLinks(links);
  if (shown.length === 0) {
    return null;
  }
  return (
    <ul className={className} data-testid="member-links">
      {shown.map(({ service, href }) => {
        const name =
          service === "website"
            ? t("memberLinks.website")
            : serviceName(service);
        return (
          <li className="inline-flex" key={service}>
            <Button asChild className="size-11" size="icon" variant="ghost">
              <a
                aria-label={name}
                href={href}
                rel="ugc nofollow noopener"
                target="_blank"
                title={name}
              >
                <ServiceIcon service={service} />
              </a>
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
