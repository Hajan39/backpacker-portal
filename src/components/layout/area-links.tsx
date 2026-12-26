import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { type AreaId, enabledFeatures } from "@/settings/features";

/** What else belongs to this part of the site, right under its heading. */
export function AreaLinks({ area }: { area: AreaId }) {
  const { t } = useTranslation();
  // Buying and borrowing have their own switch on the page.
  const links = enabledFeatures().filter(
    (feature) => feature.area === area && feature.id !== "rentals"
  );
  if (links.length === 0) {
    return null;
  }
  return (
    <ul
      className="-mx-4 mb-1 flex items-center gap-x-5 overflow-x-auto whitespace-nowrap px-4 [scrollbar-width:none] sm:mx-0 sm:mb-3 sm:flex-wrap sm:px-0"
      data-testid="area-links"
    >
      {links.map(({ id, path, icon: Icon }) => (
        <li key={id}>
          <Link
            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-muted-foreground text-sm underline-offset-4 hover:text-foreground hover:underline"
            // The registry lists only pages that exist.
            to={path as "/"}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {t(`areaLinks.${id}`)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
