import { useAuth } from "@contexts/auth/auth-context";
import { Link, type LinkProps, useLocation } from "@tanstack/react-router";
import { ChevronDown, Heart, MessageSquare, Users } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { Facebook, Instagram, Linkedin } from "@/components/common/brand-icons";
import { NewsletterSignup } from "@/components/common/newsletter-signup";
import { perkLabel } from "@/components/jobs/labels";
import { isMemberPage } from "@/hooks/use-leave-member-page";
import { cn } from "@/lib/utils";
import { CONTACT_CONFIG } from "@/settings/contact-config";
import { isApp } from "@/settings/platform";
import { canAccessCommunity, canSubmitFeedback } from "@/utils/auth-utils";
import { countryName } from "@/utils/job-format";
import { jobSearchHref } from "@/utils/job-search";
import { useMainAreas } from "./main-areas";
import { ThemePicker } from "./theme-picker";

// Server-rendered landing pages outside the app router, hence plain anchors.
const LANDING_PERKS = [
  { slug: "accommodation", perk: "accommodation" },
  { slug: "no-experience", perk: "no_experience" },
  { slug: "seasonal", perk: "seasonal" },
  { slug: "working-holiday", perk: "working_holiday" },
  { slug: "ski", perk: "ski" },
  { slug: "summer", perk: "summer" },
] as const;
const LANDING_COUNTRIES = [
  { slug: "new-zealand", code: "NZ" },
  { slug: "canada", code: "CA" },
  { slug: "australia", code: "AU" },
  { slug: "united-kingdom", code: "GB" },
];
const LANDING_CLASS =
  "inline-flex min-h-11 items-center text-night-muted hover:text-white md:min-h-8";

const SUMMARY_CLASS =
  "flex min-h-11 w-fit cursor-pointer items-center gap-1 text-night-muted hover:text-white";

type PhoneLinksProps = {
  links: readonly { to: LinkProps["to"]; label: string; hash?: string }[];
  className?: string;
};

function PhoneLinks({ links, className }: PhoneLinksProps) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 text-sm md:hidden", className)}>
      {links.map(({ to, hash, label }) => (
        <li key={label}>
          <Link
            className="inline-flex min-h-11 items-center text-night-muted hover:text-white"
            hash={hash}
            to={to}
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const Footer: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { currentUser } = useAuth();

  const memberPage = useLocation({
    select: ({ pathname }) => isMemberPage(pathname),
  });
  const areas = useMainAreas();
  // The tabs at the bottom of a phone lead to the main parts.
  const aboutLinks = [
    { to: "/info/about", label: t("footer.about.aboutUs") },
    {
      to: "/info/contact",
      hash: "advertising",
      label: t("contact.advertising.title", "Advertising"),
    },
    { to: "/ai", label: t("homepage.ai.title") },
    { to: "/faq", label: t("faq.heading") },
    { to: "/feedback", label: t("navigation.feedback") },
  ] as const;
  // The law wants these in sight, see docs/legal-rules.md.
  const legalLinks = [
    { to: "/info/contact", label: t("footer.about.contact") },
    {
      to: "/info/contact",
      hash: "operator",
      label: t("footer.legal.operator"),
    },
    { to: "/legal/terms-of-service", label: t("footer.legal.terms") },
    { to: "/legal/privacy-policy", label: t("footer.legal.privacy") },
    { to: "/legal/cookies", label: t("footer.legal.cookies") },
  ] as const;

  return (
    <footer className="bg-night pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))] text-white lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 md:py-10 lg:px-8">
        <div className="hidden gap-8 md:grid md:grid-cols-4">
          {/* Company Info */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-white">
              {t("footer.company.title")}
            </h3>
            <div className="flex space-x-4">
              <a
                aria-label={t(
                  "footer.social.instagram",
                  "BackpackerPortal on Instagram"
                )}
                className="text-night-muted transition-colors hover:text-white"
                href="https://instagram.com/backpackerportal"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                aria-label={t(
                  "footer.social.facebook",
                  "BackpackerPortal on Facebook"
                )}
                className="text-night-muted transition-colors hover:text-white"
                href="https://facebook.com/backpackerportal"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                aria-label={t(
                  "footer.social.linkedin",
                  "BackpackerPortal on LinkedIn"
                )}
                className="text-night-muted transition-colors hover:text-white"
                href="https://linkedin.com/company/backpackerportal"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-white">
              {t("footer.quickLinks.title")}
            </h3>
            <ul className="space-y-2 text-sm">
              {areas.map(({ id, to, Icon, label }) => (
                <li key={id}>
                  <Link
                    className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                    to={to}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                  to="/saved"
                >
                  <Heart className="h-4 w-4" />
                  {t("navigation.saved", "Saved")}
                </Link>
              </li>
              {canAccessCommunity(currentUser) && (
                <li>
                  <Link
                    className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                    to="/community"
                  >
                    <Users className="h-4 w-4" />
                    {t("navigation.community")}
                  </Link>
                </li>
              )}
              {canSubmitFeedback(currentUser) && (
                <li>
                  <Link
                    className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                    to="/feedback"
                  >
                    <MessageSquare className="h-4 w-4" />
                    {t("navigation.feedback")}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* About & Legal */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-white">
              {t("footer.about.title")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  to="/info/about"
                >
                  {t("footer.about.aboutUs")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  to="/info/contact"
                >
                  {t("footer.about.contact")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  hash="advertising"
                  to="/info/contact"
                >
                  {t("contact.advertising.title", "Advertising")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  to="/faq"
                >
                  {t("faq.heading")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  to="/ai"
                >
                  {t("homepage.ai.title")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-white">
              {t("footer.legal.title")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  to="/legal/privacy-policy"
                >
                  {t("footer.legal.privacy")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  to="/legal/terms-of-service"
                >
                  {t("footer.legal.terms")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  to="/legal/cookies"
                >
                  {t("footer.legal.cookies")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-night-muted transition-colors hover:text-white"
                  hash="operator"
                  to="/info/contact"
                >
                  {t("footer.legal.operator")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* On a phone a member's own page ends with its content. */}
        <div className={cn(memberPage && "max-md:hidden")}>
          <NewsletterSignup />
        </div>

        {/* Compact links on phones */}
        <PhoneLinks
          className={cn(!memberPage && "mt-3 border-night-line border-t pt-1")}
          links={legalLinks}
        />

        {/* Closed, but the links are in the page for search engines. */}
        <div className="flex flex-wrap gap-x-6 text-sm md:mt-4 md:border-night-line md:border-t md:pt-2">
          <details className="group open:basis-full md:hidden">
            <summary className={SUMMARY_CLASS}>
              {t("footer.about.title")}
              <ChevronDown
                aria-hidden="true"
                className="size-4 group-open:rotate-180"
              />
            </summary>
            <PhoneLinks links={aboutLinks} />
          </details>
          <details
            className={cn(
              "group open:basis-full",
              memberPage && "max-md:hidden"
            )}
          >
            <summary className={SUMMARY_CLASS}>
              {t("footer.popular", "Popular job searches")}
              <ChevronDown
                aria-hidden="true"
                className="size-4 group-open:rotate-180"
              />
            </summary>
            <ul className="flex flex-wrap gap-x-4">
              {LANDING_PERKS.map(({ slug, perk }) => (
                <li key={slug}>
                  <a
                    className={LANDING_CLASS}
                    href={
                      isApp
                        ? jobSearchHref({ perks: [perk] })
                        : `/jobs/with/${slug}`
                    }
                  >
                    {perkLabel(t, perk)}
                  </a>
                </li>
              ))}
              {LANDING_COUNTRIES.map(({ slug, code }) => (
                <li key={slug}>
                  <a
                    className={LANDING_CLASS}
                    href={
                      isApp
                        ? jobSearchHref({ country: code })
                        : `/jobs/in/${slug}`
                    }
                  >
                    {countryName(code, i18n.language)}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </div>

        {/* On a phone it is in the menu. */}
        <ThemePicker className="mt-6 text-night-muted max-md:hidden" />

        {/* Bottom Bar */}
        <div className="mt-1 text-night-muted md:mt-8 md:border-night-line md:border-t md:pt-6">
          <div className="flex flex-col items-start justify-between gap-1 text-xs md:flex-row md:items-center md:text-sm">
            <p>
              © {new Date().getFullYear()} BackpackerPortal.{" "}
              {t("footer.copyright")}{" "}
              <a
                className="underline hover:text-white"
                href={`mailto:${CONTACT_CONFIG.email.general}`}
              >
                {CONTACT_CONFIG.email.general}
              </a>
            </p>
            <p className="hidden md:block">
              {t("footer.madeWith")}{" "}
              <Heart
                aria-hidden="true"
                className="inline size-3.5 fill-current"
              />{" "}
              {t("footer.forTravelers")}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
