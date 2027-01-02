import { useAuth } from "@contexts/auth/auth-context";
import EmailVerificationBanner from "@forms/auth/email-verification-banner";
import { Link } from "@tanstack/react-router";
import { Button } from "@ui/button";
import {
  Bed,
  BookOpen,
  CircleHelp,
  Globe,
  Heart,
  LogIn,
  LogOut,
  Menu,
  Search,
  Smartphone,
  UserPlus,
  Users,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { OPEN_COMMAND_PALETTE_EVENT } from "@/components/common/command-palette";
import { ConnectionStatusBanner } from "@/components/common/connection-status-banner";
import { openPhoneApp } from "@/components/common/phone-app";
import { Sheet } from "@/components/ui/sheet";
import { MemberAvatar } from "@/components/user/member-avatar";
import { useUser } from "@/contexts/user/user-context";
import { useMergeGuestSavedJobs } from "@/hooks/use-favorites";
import { useLeaveMemberPage } from "@/hooks/use-leave-member-page";
import { cn } from "@/lib/utils";
import { useInstallState } from "@/services/notifications/app-install";
import { isFeatureEnabled, startOf } from "@/settings/features";
import { canAccessMessenger } from "@/utils/auth-utils";
import { getUserDisplayName } from "@/utils/user-utils";
import { AuthDialog } from "./auth-dialog";
import LanguageModal, { languages } from "./language-modal";
import { OPEN_MOBILE_MENU_EVENT } from "./menu-events";
import { MessagesLink } from "./messages-link";
import Navigation from "./navigation";
import NotificationsBell from "./notifications-bell";
import { ThemePicker } from "./theme-picker";
import { useAuthDialog } from "./use-auth-dialog";
import { useMemberLinks } from "./use-member-links";
import { useReturnFocus } from "./use-return-focus";
import { UserMenu } from "./user-menu";

const nameOfLanguage = (code: string) =>
  languages.find((language) => language.code === code)?.nativeName ??
  code.toUpperCase();

// The registry lists only pages that exist.
const STAYS = startOf("stays") as "/stays";
const MENU_LINK_CLASS =
  "flex min-h-12 items-center gap-3 rounded-lg px-3 font-medium text-foreground hover:bg-muted";

/** The same row when it does something instead of leading somewhere. */
const MENU_ROW_CLASS =
  "h-12 w-full justify-start gap-3 px-3 text-left text-base";

const Header: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { currentUser, logout, loading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const openSearch = () =>
    window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT));
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { rememberOpener, restoreFocus } = useReturnFocus(menuButtonRef);
  const auth = useAuthDialog(rememberOpener);
  useMergeGuestSavedJobs();

  // What opened the menu (header button or bottom navigation).
  const menuOpener = useRef<HTMLElement | null>(null);
  // Set when a menu item opens another dialog, which then owns the focus.
  const handingOver = useRef(false);

  const openMenu = () => {
    menuOpener.current = document.activeElement as HTMLElement | null;
    handingOver.current = false;
    setIsMobileMenuOpen(true);
  };

  useEffect(() => {
    window.addEventListener(OPEN_MOBILE_MENU_EVENT, openMenu);
    return () => window.removeEventListener(OPEN_MOBILE_MENU_EVENT, openMenu);
  });

  const [brandFirst, brandSecond] = t("brand.name").split(" ");
  const memberLinks = useMemberLinks();
  const { profile } = useUser();
  const memberName = currentUser ? getUserDisplayName(currentUser) : "";
  const installState = useInstallState();
  const handOver = () => {
    handingOver.current = true;
    setIsMobileMenuOpen(false);
  };

  const closeMenu = () => setIsMobileMenuOpen(false);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  const leaveMemberPage = useLeaveMemberPage();
  const handleLogout = async () => {
    try {
      await logout();
      leaveMemberPage();
    } catch (error) {
      console.error(error);
      // Handle logout error silently for now
    }
  };

  const isAuthenticated = !!currentUser;
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language;

  return (
    <>
      <header className="sticky top-0 z-50 border-border border-b bg-card/90 backdrop-blur-md">
        <ConnectionStatusBanner />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between md:h-16">
            {/* Left: Logo and Brand */}
            <div className="flex items-center">
              <Link
                className="group flex shrink-0 items-center gap-2 sm:gap-3"
                data-testid="brand"
                to="/"
              >
                <img
                  alt={t("ui.brandLogo", "BackpackerPortal logo")}
                  className="h-8 w-8 rounded-lg"
                  height={32}
                  src="/icons/icon.svg"
                  width={32}
                />
                {/* Four buttons for members leave no room on narrow phones. */}
                <span
                  className={`whitespace-nowrap font-semibold text-base text-foreground tracking-tight sm:text-lg lg:hidden xl:inline ${currentUser ? "max-[439px]:hidden" : ""}`}
                >
                  {brandFirst}{" "}
                  <span className="text-primary">{brandSecond}</span>
                </span>
              </Link>
            </div>

            {/* Below this width the tabs at the bottom lead to the same places. */}
            <div className="hidden justify-center lg:flex">
              <Navigation />
            </div>

            {/* The same search as behind the icon on smaller screens. */}
            <Button
              className="hidden w-44 justify-start gap-2 font-normal text-muted-foreground xl:flex"
              onClick={openSearch}
              size="sm"
              type="button"
              variant="outline"
            >
              <Search aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">
                {t("commandPalette.placeholder", "Search or jump to…")}
              </span>
            </Button>

            {/* Right: Desktop Notifications, Messages, Auth and Language + Mobile Messages & Menu Button */}
            <div className="flex items-center gap-1 md:gap-3">
              {/* Mobile Only: open command palette (search + quick nav) */}
              <Button
                aria-label={t("commandPalette.open", "Search")}
                className="rounded-full xl:hidden"
                onClick={openSearch}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Search
                  aria-hidden="true"
                  className="size-5 text-muted-foreground"
                />
              </Button>

              {/* One instance for all widths: it holds a realtime channel */}
              {currentUser && <NotificationsBell />}

              {currentUser && canAccessMessenger(currentUser) && (
                <MessagesLink />
              )}

              {/* Desktop Only: Auth and Language */}
              <div className="hidden items-center gap-2 md:flex">
                {/* Language Switcher */}
                <Button
                  aria-label={`${t("ui.languageSelector", "Language selector")}: ${currentLanguage.toUpperCase()}`}
                  className="gap-2"
                  onClick={() => {
                    rememberOpener();
                    setShowLanguageModal(true);
                  }}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <div className="flex items-center space-x-2">
                    <span className="hidden font-medium text-foreground sm:inline">
                      {currentLanguage.toUpperCase()}
                    </span>
                    <Globe className="h-3 w-3 text-muted-foreground transition-colors duration-200 group-hover:text-primary" />
                  </div>
                </Button>

                {/* Auth Section */}
                {currentUser ? (
                  <UserMenu onLogout={handleLogout} />
                ) : // biome-ignore lint/style/noNestedTernary: standard authenticated/loading/guest pattern
                loading ? (
                  // Loading state - show skeleton instead of login buttons
                  <div className="flex items-center space-x-3">
                    <div className="h-9 w-20 animate-pulse rounded-md bg-muted-strong" />
                    <div className="h-9 w-24 animate-pulse rounded-md bg-muted-strong" />
                  </div>
                ) : (
                  <div className="flex items-center space-x-3">
                    <Button
                      data-auth="login"
                      onClick={(e) =>
                        auth.openAuth("login", { opener: e.currentTarget })
                      }
                      size="sm"
                      variant="ghost"
                    >
                      {t("auth.signIn")}
                    </Button>
                    <Button
                      data-auth="register"
                      onClick={(e) =>
                        auth.openAuth("register", { opener: e.currentTarget })
                      }
                      size="sm"
                    >
                      {t("auth.signUp")}
                    </Button>
                  </div>
                )}
              </div>

              {/* Mobile Menu Button */}
              <div className="md:hidden">
                <Button
                  aria-expanded={isMobileMenuOpen}
                  aria-haspopup="dialog"
                  aria-label={t("navigation.menu", "Menu")}
                  className="rounded-full"
                  onClick={openMenu}
                  ref={menuButtonRef}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <Menu aria-hidden="true" className="h-6 w-6" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <Sheet
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!handingOver.current) {
            menuOpener.current?.focus();
          }
        }}
        onOpenChange={setIsMobileMenuOpen}
        open={isMobileMenuOpen}
        side="right"
        title={t("navigation.menu", "Menu")}
      >
        {!(isAuthenticated || loading) && (
          <div className="mb-4 space-y-2 border-border border-b pb-4">
            <Button
              className="h-11 w-full"
              onClick={() => {
                handOver();
                auth.openAuth("register");
              }}
              size="lg"
              type="button"
            >
              <UserPlus aria-hidden="true" className="mr-2 h-5 w-5" />
              {t("auth.register", "Register")}
            </Button>
            <Button
              className="h-11 w-full"
              onClick={() => {
                handOver();
                auth.openAuth("login");
              }}
              size="lg"
              type="button"
              variant="outline"
            >
              <LogIn aria-hidden="true" className="mr-2 h-5 w-5" />
              {t("auth.login", "Login")}
            </Button>
          </div>
        )}

        {currentUser && (
          <Link
            className="mb-2 flex items-center gap-3 rounded-lg bg-muted p-3 hover:bg-muted-strong"
            onClick={closeMenu}
            to="/me/profile"
          >
            <MemberAvatar
              className="size-11"
              name={memberName || currentUser.email}
              photo={
                profile?.profile_picture ||
                currentUser.user_metadata?.avatar_url
              }
            />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-foreground">
                {memberName || currentUser.email}
              </span>
              <span className="block text-muted-foreground text-sm">
                {t("user.myProfile", "My Profile")}
              </span>
            </span>
          </Link>
        )}

        <nav aria-label={t("navigation.menu", "Menu")} className="space-y-1">
          {memberLinks.map(({ to, Icon, label }) => (
            <Link
              className={cn(
                MENU_LINK_CLASS,
                to === "/admin" &&
                  "bg-primary-soft text-primary hover:bg-primary-soft"
              )}
              key={to}
              onClick={closeMenu}
              to={to}
            >
              <Icon aria-hidden="true" className="size-5 opacity-70" />
              {label}
            </Link>
          ))}
          {isAuthenticated && <hr className="my-2 border-border" />}
          {isFeatureEnabled("stays") && (
            <Link className={MENU_LINK_CLASS} onClick={closeMenu} to={STAYS}>
              <Bed
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
              {t("areaLinks.stays")}
            </Link>
          )}
          {isAuthenticated ? (
            <>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/guides"
              >
                <BookOpen
                  aria-hidden="true"
                  className="size-5 text-muted-foreground"
                />
                {t("nav.mobile.guides", "Guides")}
              </Link>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/community"
              >
                <Users
                  aria-hidden="true"
                  className="size-5 text-muted-foreground"
                />
                {t("navigation.community", "Community")}
              </Link>
            </>
          ) : (
            <Link className={MENU_LINK_CLASS} onClick={closeMenu} to="/saved">
              <Heart
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
              {t("navigation.saved", "Saved")}
            </Link>
          )}
          <Link className={MENU_LINK_CLASS} onClick={closeMenu} to="/faq">
            <CircleHelp
              aria-hidden="true"
              className="size-5 text-muted-foreground"
            />
            {t("faq.heading")}
          </Link>
          {installState !== "app" && (
            <Button
              className={MENU_ROW_CLASS}
              onClick={() => {
                handOver();
                openPhoneApp();
              }}
              type="button"
              variant="ghost"
            >
              <Smartphone
                aria-hidden="true"
                className="h-5 w-5 text-muted-foreground"
              />
              {t("install.open", "Add to your phone")}
            </Button>
          )}
          {isAuthenticated && (
            <Button
              className={cn(
                MENU_ROW_CLASS,
                "text-danger hover:bg-danger-soft hover:text-danger"
              )}
              data-testid="logout-button-mobile"
              onClick={() => {
                closeMenu();
                handleLogout();
              }}
              type="button"
              variant="ghost"
            >
              <LogOut aria-hidden="true" className="h-5 w-5" />
              {t("auth.signOut", "Sign out")}
            </Button>
          )}
        </nav>

        {/* Language Switcher */}
        <div className="mt-4 border-border border-t pt-4">
          <Button
            className={MENU_ROW_CLASS}
            onClick={() => {
              handOver();
              rememberOpener();
              setShowLanguageModal(true);
            }}
            type="button"
            variant="ghost"
          >
            <span className="flex-1 font-medium text-foreground">
              {t("navigation.language", "Language")}:{" "}
              {nameOfLanguage(currentLanguage)}
            </span>
            <Globe
              aria-hidden="true"
              className="h-5 w-5 text-muted-foreground"
            />
          </Button>
          <ThemePicker className="mt-3 px-3 text-foreground" />
        </div>
      </Sheet>

      {/* Email Verification Banner */}
      <div className="mx-auto w-full max-w-7xl px-4 py-3 empty:hidden sm:px-6 lg:px-8">
        <EmailVerificationBanner className="sm:py-2.5" />
      </div>

      {/* Auth Modal */}
      <AuthDialog
        mode={auth.mode}
        onCloseAutoFocus={restoreFocus}
        onDismiss={auth.dismiss}
        onModeChange={auth.setMode}
        onSuccess={auth.succeed}
        open={auth.open}
        showNotice={auth.showNotice}
      />

      {/* Language Modal */}
      <LanguageModal
        currentLanguage={currentLanguage}
        isOpen={showLanguageModal}
        onClose={() => setShowLanguageModal(false)}
        onCloseAutoFocus={restoreFocus}
        onLanguageChange={changeLanguage}
      />
    </>
  );
};

export default Header;
