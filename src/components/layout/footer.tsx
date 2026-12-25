import { useAuth } from "@contexts/auth/auth-context";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Briefcase,
  Facebook,
  Heart,
  Instagram,
  Linkedin,
  Map as MapIcon,
  MessageSquare,
  ShoppingBag,
  Users,
} from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { NewsletterSignup } from "@/components/common/newsletter-signup";
import { perkLabel } from "@/components/jobs/labels";
import { CONTACT_CONFIG } from "@/settings/contact-config";
import { canAccessCommunity, canSubmitFeedback } from "@/utils/auth-utils";
import { countryName } from "@/utils/job-format";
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

const Footer: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { currentUser } = useAuth();

  const mobileLinks = [
    { to: "/marketplace/listings", label: t("navigation.listings") },
    { to: "/travel", label: t("navigation.travelPlans", "Travel plans") },
    { to: "/info/about", label: t("footer.about.aboutUs") },
    { to: "/info/contact", label: t("footer.about.contact") },
    { to: "/ai", label: t("homepage.ai.title") },
    { to: "/info/help", label: t("footer.about.help") },
    { to: "/legal/privacy-policy", label: t("footer.legal.privacy") },
    { to: "/legal/terms-of-service", label: t("footer.legal.terms") },
    { to: "/legal/cookies", label: t("footer.legal.cookies") },
  ] as const;

  return (
    <footer className="bg-night pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))] text-white lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-10 lg:px-8">
        <div className="hidden gap-8 md:grid md:grid-cols-4">
          {/* Company Info */}
          <div className="space-y-4">
            <h3 className="font-sans font-semibold text-sm text-white">
              {t("footer.company.title")}
            </h3>
            <p className="text-night-muted text-sm">
              {t("footer.company.description")}
            </p>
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
            <h3 className="font-sans font-semibold text-sm text-white">
              {t("footer.quickLinks.title")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                  to="/marketplace/jobs"
                >
                  <Briefcase className="h-4 w-4" />
                  {t("navigation.jobs")}
                </Link>
              </li>
              <li>
                <Link
                  className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                  to="/saved"
                >
                  <Heart className="h-4 w-4" />
                  {t("navigation.saved", "Saved")}
                </Link>
              </li>
              <li>
                <a
                  className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                  href="/guides"
                >
                  <BookOpen className="h-4 w-4" />
                  {t("navigation.guides", "Guides")}
                </a>
              </li>
              <li>
                <Link
                  className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                  to="/travel"
                >
                  <MapIcon className="h-4 w-4" />
                  {t("navigation.travelPlans", "Travel plans")}
                </Link>
              </li>
              <li>
                <Link
                  className="flex items-center gap-2 text-night-muted transition-colors hover:text-white"
                  to="/marketplace/listings"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {t("navigation.listings", "Marketplace")}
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
            <h3 className="font-sans font-semibold text-sm text-white">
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
                  to="/info/help"
                >
                  {t("footer.about.help")}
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
            <h3 className="font-sans font-semibold text-sm text-white">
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
            </ul>
          </div>
        </div>

        <nav
          aria-label={t("footer.popular", "Popular job searches")}
          className="md:mt-8 md:border-night-line md:border-t md:pt-4"
        >
          <ul className="flex flex-wrap gap-x-4 text-sm">
            {LANDING_PERKS.map(({ slug, perk }) => (
              <li key={slug}>
                <a className={LANDING_CLASS} href={`/jobs/with/${slug}`}>
                  {t("footer.jobsWith", "Jobs: {{what}}", {
                    what: perkLabel(t, perk),
                  })}
                </a>
              </li>
            ))}
            {LANDING_COUNTRIES.map(({ slug, code }) => (
              <li key={slug}>
                <a className={LANDING_CLASS} href={`/jobs/in/${slug}`}>
                  {t("footer.jobsWith", "Jobs: {{what}}", {
                    what: countryName(code, i18n.language),
                  })}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Newsletter / job alerts email capture */}
        <NewsletterSignup />

        {/* Compact link row on phones */}
        <ul className="mt-4 flex flex-wrap gap-x-4 border-night-line border-t pt-2 text-sm md:hidden">
          {mobileLinks.map((link) => (
            <li key={link.to}>
              <Link
                className="inline-flex min-h-11 items-center text-night-muted hover:text-white"
                to={link.to}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <ThemePicker className="mt-6 text-night-muted" />

        {/* Bottom Bar */}
        <div className="mt-2 text-night-muted md:mt-8 md:border-night-line md:border-t md:pt-6">
          <div className="flex flex-col items-start justify-between gap-1 text-xs md:flex-row md:items-center md:text-sm">
            <p>
              © {new Date().getFullYear()} BackpackerPortal.{" "}
              {t("footer.copyright")}{" "}
              {t(
                "footer.operator",
                "Operated by {{name}}, company ID {{id}}, {{address}}.",
                {
                  name: CONTACT_CONFIG.company.legalName,
                  id: CONTACT_CONFIG.company.registrationNumber,
                  address: `${CONTACT_CONFIG.address.street}, ${CONTACT_CONFIG.address.postalCode} ${CONTACT_CONFIG.address.city}`,
                }
              )}
            </p>
            <p className="hidden md:block">
              {t("footer.madeWith")} ❤️ {t("footer.forTravelers")}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
