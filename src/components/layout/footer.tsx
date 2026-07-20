import { useAuth } from "@contexts/auth/auth-context";
import { Link } from "@tanstack/react-router";
import {
  Briefcase,
  Facebook,
  Instagram,
  Linkedin,
  MessageSquare,
  ShoppingBag,
  Users,
} from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { NewsletterSignup } from "@/components/common/newsletter-signup";
import { canAccessCommunity, canSubmitFeedback } from "@/utils/auth-utils";

const Footer: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <footer className="bg-gray-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Company Info */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg text-white">
              {t("footer.company.title")}
            </h3>
            <p className="text-gray-300 text-sm">
              {t("footer.company.description")}
            </p>
            <div className="flex space-x-4">
              <a
                className="text-gray-400 transition-colors hover:text-white"
                href="https://instagram.com/backpackerportal"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                className="text-gray-400 transition-colors hover:text-white"
                href="https://facebook.com/backpackerportal"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                className="text-gray-400 transition-colors hover:text-white"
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
            <h3 className="font-semibold text-lg text-white">
              {t("footer.quickLinks.title")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="flex items-center gap-2 text-gray-300 transition-colors hover:text-white"
                  to="/marketplace/jobs"
                >
                  <Briefcase className="h-4 w-4" />
                  {t("navigation.jobs")}
                </Link>
              </li>
              <li>
                <Link
                  className="flex items-center gap-2 text-gray-300 transition-colors hover:text-white"
                  to="/marketplace/listings"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {t("navigation.listings", "Tržiště")}
                </Link>
              </li>
              {canAccessCommunity(currentUser) && (
                <li>
                  <Link
                    className="flex items-center gap-2 text-gray-300 transition-colors hover:text-white"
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
                    className="flex items-center gap-2 text-gray-300 transition-colors hover:text-white"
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
            <h3 className="font-semibold text-lg text-white">
              {t("footer.about.title")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/info/about"
                >
                  {t("footer.about.aboutUs")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/info/contact"
                >
                  {t("footer.about.contact")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/info/help"
                >
                  {t("footer.about.help")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg text-white">
              {t("footer.legal.title")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/legal/privacy-policy"
                >
                  {t("footer.legal.privacy")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/legal/terms-of-service"
                >
                  {t("footer.legal.terms")}
                </Link>
              </li>
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/legal/cookies"
                >
                  {t("footer.legal.cookies")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Newsletter / job alerts email capture */}
        <NewsletterSignup />

        {/* Bottom Bar */}
        <div className="mt-12 border-gray-800 border-t pt-8">
          <div className="flex flex-col items-center justify-between gap-4 text-center text-gray-400 text-sm md:flex-row">
            <p>
              © {new Date().getFullYear()} BackpackerPortal.{" "}
              {t("footer.copyright")}
            </p>
            <p>
              {t("footer.madeWith")} ❤️ {t("footer.forTravelers")}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
