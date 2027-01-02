import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { CONTACT_CONFIG } from "@/settings/contact-config";
import Footer from "./footer";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
  useLocation: () => ({ pathname: "/" }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));
vi.mock("@contexts/auth/auth-context", () => ({ useAuth: () => ({}) }));
vi.mock("@/components/common/newsletter-signup", () => ({
  NewsletterSignup: () => null,
}));
vi.mock("./main-areas", () => ({ useMainAreas: () => [] }));
vi.mock("./theme-picker", () => ({ ThemePicker: () => null }));

const icon = () =>
  screen.queryByRole("link", { name: "footer.social.instagram" });

afterEach(() => {
  Object.assign(CONTACT_CONFIG.social, { instagram: null });
});

it("links to no account that we do not have", () => {
  render(<Footer />);
  expect(icon()).not.toBeInTheDocument();
});

it("links to our account once it is written down", () => {
  Object.assign(CONTACT_CONFIG.social, {
    instagram: "https://www.instagram.com/example",
  });
  render(<Footer />);
  expect(icon()).toHaveAttribute("href", "https://www.instagram.com/example");
});
