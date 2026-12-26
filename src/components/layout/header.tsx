import { useAuth } from "@contexts/auth/auth-context";
import { useMessages } from "@contexts/messages/messages-context";
import { useUser } from "@contexts/user/user-context";
import EmailVerificationBanner from "@forms/auth/email-verification-banner";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import {
  Briefcase,
  CircleHelp,
  FileText,
  Gift,
  Globe,
  Heart,
  Info,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Search,
  Settings,
  ShoppingBag,
  Smartphone,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AdminLink } from "@/components/admin/admin-link";
import { openPhoneApp } from "@/components/common/phone-app";
import { Sheet } from "@/components/common/sheet";
import { useMergeGuestSavedJobs } from "@/hooks/use-favorites";
import { useInstallState } from "@/services/notifications/app-install";
import { canAccessMessenger } from "@/utils/auth-utils";
import { getUserDisplayName } from "@/utils/user-utils";
import { OPEN_COMMAND_PALETTE_EVENT } from "../common/command-palette";
import { AuthDialog } from "./auth-dialog";
import { GlobalSearch } from "./global-search";
import LanguageModal, { languages } from "./language-modal";
import { useMainAreas } from "./main-areas";
import { OPEN_MOBILE_MENU_EVENT } from "./menu-events";
import Navigation from "./navigation";
import NotificationsBell from "./notifications-bell";
import { ThemePicker } from "./theme-picker";
import { useAuthDialog } from "./use-auth-dialog";
import { useReturnFocus } from "./use-return-focus";

const nameOfLanguage = (code: string) =>
  languages.find((language) => language.code === code)?.nativeName ??
  code.toUpperCase();

const MENU_LINK_CLASS =
  "flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium text-foreground hover:bg-muted";

const Header: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { currentUser, logout, loading } = useAuth();
  const { profile } = useUser();
  const { unreadCount } = useMessages();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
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
  const mainAreas = useMainAreas();
  const installState = useInstallState();
  const handOver = () => {
    handingOver.current = true;
    setIsMobileMenuOpen(false);
  };

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setShowUserMenu(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowUserMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const closeMenu = () => setIsMobileMenuOpen(false);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  const handleLogout = async () => {
    try {
      await logout();
      setShowUserMenu(false);
    } catch (error) {
      console.error(error);
      // Handle logout error silently for now
    }
  };

  const isAuthenticated = !!currentUser;
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language;

  return (
    <>
      <header className="sticky top-0 z-50 border-border border-b bg-card/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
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
                  className={`whitespace-nowrap font-bold text-base text-foreground tracking-tight sm:text-lg lg:hidden xl:inline ${currentUser ? "max-[439px]:hidden" : ""}`}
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

            {/* Global Search - Desktop */}
            <GlobalSearch className="hidden w-44 xl:flex" />

            {/* Right: Desktop Notifications, Messages, Auth and Language + Mobile Messages & Menu Button */}
            <div className="flex items-center gap-1 md:gap-3">
              {/* Mobile Only: open command palette (search + quick nav) */}
              <button
                aria-label={t("commandPalette.open", "Search")}
                className="inline-flex size-11 items-center justify-center rounded-full hover:bg-muted xl:hidden"
                onClick={() =>
                  window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT))
                }
                type="button"
              >
                <Search className="h-5 w-5 text-muted-foreground" />
              </button>

              {/* One instance for all widths: it holds a realtime channel */}
              {currentUser && <NotificationsBell />}

              {/* Mobile Only: Messages */}
              {currentUser && canAccessMessenger(currentUser) && (
                <button
                  aria-label={t("navigation.messages", "Messages")}
                  className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-muted md:hidden"
                  onClick={() => {
                    navigate({
                      to: "/me/messages",
                      resetScroll: true,
                      replace: false,
                    });
                  }}
                  type="button"
                >
                  <MessageCircle className="h-5 w-5 text-muted-foreground" />
                  {unreadCount > 0 && (
                    <span className="-right-1 -top-1 absolute inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 font-bold text-white text-xs">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
              )}

              {/* Desktop Only: Notifications, Messages, Auth and Language */}
              <div className="hidden items-center space-x-4 md:flex">
                {currentUser && canAccessMessenger(currentUser) && (
                  <button
                    aria-label={t("navigation.messages", "Messages")}
                    className="relative inline-flex items-center"
                    onClick={() => {
                      navigate({
                        to: "/me/messages",
                        resetScroll: true,
                        replace: false,
                      });
                    }}
                    type="button"
                  >
                    <MessageCircle className="h-5 w-5 text-muted-foreground" />
                    {unreadCount > 0 && (
                      <span className="-right-1 -top-1 absolute inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 font-bold text-white text-xs">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </button>
                )}
                {/* Language Switcher */}
                <button
                  aria-label={`${t("ui.languageSelector", "Language selector")}: ${currentLanguage.toUpperCase()}`}
                  className="group relative flex items-center space-x-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm transition-colors hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring"
                  onClick={() => {
                    rememberOpener();
                    setShowLanguageModal(true);
                  }}
                  type="button"
                >
                  <div className="flex items-center space-x-2">
                    <span className="hidden font-medium text-foreground sm:inline">
                      {currentLanguage.toUpperCase()}
                    </span>
                    <Globe className="h-3 w-3 text-muted-foreground transition-colors duration-200 group-hover:text-primary" />
                  </div>
                </button>

                {/* Auth Section */}
                {currentUser ? (
                  <div className="relative" ref={userMenuRef}>
                    <button
                      aria-expanded={showUserMenu}
                      className="flex items-center space-x-2 rounded-full p-2 text-sm hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring"
                      data-testid="user-menu"
                      onClick={() => setShowUserMenu(!showUserMenu)}
                      type="button"
                    >
                      {/* Avatar - profile picture > Google picture > initials */}
                      {profile?.profile_picture ||
                      currentUser.user_metadata?.avatar_url ? (
                        <img
                          alt={t("ui.userAvatar", "User avatar")}
                          className="h-8 w-8 rounded-full object-cover ring-1 ring-ring"
                          height={32}
                          src={
                            profile?.profile_picture ||
                            currentUser.user_metadata?.avatar_url
                          }
                          width={32}
                        />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-line ring-1 ring-ring">
                          <span className="font-medium text-primary text-xs">
                            {getUserDisplayName(currentUser)
                              ?.charAt(0)
                              .toUpperCase() ||
                              currentUser.email?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                      <svg
                        className={`h-4 w-4 transition-transform ${showUserMenu ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <title>{t("ui.userMenu", "User menu")}</title>
                        <path
                          d="M19 9l-7 7-7-7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                        />
                      </svg>
                    </button>

                    {/* User Dropdown Menu */}
                    {showUserMenu && (
                      <div className="absolute top-full right-0 z-[100] mt-2 w-56 rounded-md border border-border bg-card py-1 shadow-xl ring-1 ring-black/5">
                        <div className="border-border border-b px-4 py-3">
                          <p className="font-medium text-foreground text-sm">
                            {getUserDisplayName(currentUser) ||
                              t("user.profile")}
                          </p>
                          <p className="truncate text-muted-foreground text-sm">
                            {currentUser.email}
                          </p>
                        </div>

                        <Link
                          className="block px-4 py-2 text-foreground text-sm hover:bg-muted"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/profile"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>{t("user.myProfile", "My Profile")}</title>
                              <path
                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>{t("user.myProfile")}</span>
                          </div>
                        </Link>
                        <Link
                          className="flex items-center space-x-2 px-4 py-2 text-foreground text-sm hover:bg-muted"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/applications"
                        >
                          <FileText aria-hidden="true" className="h-4 w-4" />
                          <span>
                            {t(
                              "applications.myApplications.title",
                              "My Applications"
                            )}
                          </span>
                        </Link>

                        <Link
                          className="flex items-center space-x-2 px-4 py-2 text-foreground text-sm hover:bg-muted"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/invite"
                        >
                          <Gift aria-hidden="true" className="h-4 w-4" />
                          <span>{t("invite.menu", "Invite friends")}</span>
                        </Link>

                        <Link
                          className="block px-4 py-2 text-foreground text-sm hover:bg-muted"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/jobs"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>
                                {t("jobs.my.menu", "My job offers")}
                              </title>
                              <path
                                d="M4 7h16M4 12h16M4 17h16"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>{t("jobs.my.menu", "My job offers")}</span>
                          </div>
                        </Link>

                        <Link
                          className="block px-4 py-2 text-foreground text-sm hover:bg-muted"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/listings"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>
                                {t("navigation.myListings", "My Listings")}
                              </title>
                              <path
                                d="M3 13l2-5h14l2 5M5 13h14M7 16h10M7 16l-2 3M17 16l2 3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>
                              {t("navigation.myListings", "My listings")}
                            </span>
                          </div>
                        </Link>

                        <Link
                          className="block px-4 py-2 text-foreground text-sm hover:bg-muted"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/travel"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>
                                {t(
                                  "navigation.myTravelPlans",
                                  "My Travel Plans"
                                )}
                              </title>
                              <path
                                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m0 0L9 7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>
                              {t("navigation.myTravelPlans", "My travel plans")}
                            </span>
                          </div>
                        </Link>

                        <Link
                          className="block px-4 py-2 text-foreground text-sm hover:bg-muted"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/favorites"
                        >
                          <div className="flex items-center space-x-2">
                            <Heart className="h-4 w-4" />
                            <span>
                              {t("navigation.favorites", "Favorites")}
                            </span>
                          </div>
                        </Link>

                        <AdminLink
                          className="flex items-center space-x-2 px-4 py-2 text-foreground text-sm hover:bg-muted"
                          iconClassName="h-4 w-4"
                          onClick={() => setShowUserMenu(false)}
                        />

                        <Link
                          className="block px-4 py-2 text-foreground text-sm hover:bg-muted"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/settings"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>{t("user.settings", "Settings")}</title>
                              <path
                                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                              <path
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>{t("user.settings")}</span>
                          </div>
                        </Link>

                        <button
                          className="block w-full px-4 py-2 text-left text-foreground text-sm hover:bg-muted"
                          data-testid="logout-button"
                          onClick={handleLogout}
                          type="button"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>{t("auth.signOut", "Sign Out")}</title>
                              <path
                                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>{t("auth.signOut")}</span>
                          </div>
                        </button>
                      </div>
                    )}
                  </div>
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
                <button
                  aria-expanded={isMobileMenuOpen}
                  aria-haspopup="dialog"
                  aria-label={t("navigation.menu", "Menu")}
                  className="inline-flex size-11 items-center justify-center rounded-full text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring"
                  onClick={openMenu}
                  ref={menuButtonRef}
                  type="button"
                >
                  <Menu aria-hidden="true" className="h-6 w-6" />
                </button>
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
            <p className="text-muted-foreground text-sm">
              {t(
                "navigation.guestNote",
                "No account needed to search or save jobs."
              )}
            </p>
            <Button
              className="h-11 w-full rounded-xl bg-primary hover:bg-primary-hover"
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
              className="h-11 w-full rounded-xl"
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

        <nav aria-label={t("navigation.menu", "Menu")} className="space-y-1">
          {mainAreas.map(({ id, to, Icon, label }) => (
            <Link
              className={MENU_LINK_CLASS}
              key={id}
              onClick={closeMenu}
              to={to}
            >
              <Icon
                aria-hidden="true"
                className="h-5 w-5 text-muted-foreground"
              />
              {label}
            </Link>
          ))}
          <hr className="my-2 border-border" />
          <Link className={MENU_LINK_CLASS} onClick={closeMenu} to="/saved">
            <Heart
              aria-hidden="true"
              className="h-5 w-5 text-muted-foreground"
            />
            {t("navigation.saved", "Saved")}
          </Link>
          {isAuthenticated && (
            <>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/community"
              >
                <Users
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("navigation.community", "Community")}
              </Link>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/feedback"
              >
                <MessageSquare
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("navigation.feedback", "Feedback")}
              </Link>
            </>
          )}
          <Link className={MENU_LINK_CLASS} onClick={closeMenu} to="/info/help">
            <CircleHelp
              aria-hidden="true"
              className="h-5 w-5 text-muted-foreground"
            />
            {t("footer.about.help", "Help")}
          </Link>
          <Link
            className={MENU_LINK_CLASS}
            onClick={closeMenu}
            to="/info/about"
          >
            <Info
              aria-hidden="true"
              className="h-5 w-5 text-muted-foreground"
            />
            {t("footer.about.aboutUs", "About Us")}
          </Link>
          {installState !== "app" && (
            <button
              className={`${MENU_LINK_CLASS} w-full text-left`}
              onClick={() => {
                handOver();
                openPhoneApp();
              }}
              type="button"
            >
              <Smartphone
                aria-hidden="true"
                className="h-5 w-5 text-muted-foreground"
              />
              {t("install.open", "Add to your phone")}
            </button>
          )}
        </nav>

        {isAuthenticated && (
          <div className="mt-4 border-border border-t pt-4">
            <h3 className="mb-2 px-3 font-sans font-semibold text-muted-foreground text-xs uppercase tracking-wide">
              {t("navigation.mySection", "My")}
            </h3>
            <div className="space-y-1">
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/me/profile"
              >
                <User
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("navigation.profile", "Profile")}
              </Link>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/me/applications"
              >
                <FileText
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("applications.myApplications.title", "My Applications")}
              </Link>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/me/invite"
              >
                <Gift
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("invite.menu", "Invite friends")}
              </Link>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/me/jobs"
              >
                <Briefcase
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("jobs.my.menu", "My job offers")}
              </Link>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/me/listings"
              >
                <ShoppingBag
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("navigation.myListings", "My Listings")}
              </Link>
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/me/favorites"
              >
                <Heart
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("navigation.favorites", "Favorites")}
              </Link>
              <AdminLink
                className={MENU_LINK_CLASS}
                iconClassName="h-5 w-5 text-muted-foreground"
                onClick={closeMenu}
              />
              <Link
                className={MENU_LINK_CLASS}
                onClick={closeMenu}
                to="/me/settings"
              >
                <Settings
                  aria-hidden="true"
                  className="h-5 w-5 text-muted-foreground"
                />
                {t("navigation.settings", "Settings")}
              </Link>
              <button
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-medium text-danger hover:bg-danger-soft"
                data-testid="logout-button-mobile"
                onClick={() => {
                  closeMenu();
                  handleLogout();
                }}
                type="button"
              >
                <LogOut aria-hidden="true" className="h-5 w-5" />
                {t("auth.signOut", "Sign out")}
              </button>
            </div>
          </div>
        )}

        {/* Language Switcher */}
        <div className="mt-4 border-border border-t pt-4">
          <button
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-muted"
            onClick={() => {
              handOver();
              rememberOpener();
              setShowLanguageModal(true);
            }}
            type="button"
          >
            <span className="flex-1 font-medium text-foreground">
              {t("navigation.language", "Language")}:{" "}
              {nameOfLanguage(currentLanguage)}
            </span>
            <Globe
              aria-hidden="true"
              className="h-5 w-5 text-muted-foreground"
            />
          </button>
          <ThemePicker className="mt-3 px-3 text-foreground" />
        </div>
      </Sheet>

      {/* Email Verification Banner */}
      <EmailVerificationBanner className="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8" />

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
