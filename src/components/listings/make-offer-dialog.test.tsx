import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ListingWithDetails } from "@/types/listings";

const createOffer = vi.hoisted(() => vi.fn());
vi.mock("@/services/listings/listings-service", () => ({
  createOffer,
  updateOffer: vi.fn(),
}));
vi.mock("@/contexts/auth/auth-context", () => ({
  useAuth: () => ({ currentUser: { id: "buyer" } }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { resolvedLanguage: "en" },
  }),
}));
// Opens a help text from the files of the site.
vi.mock("@ui/label", () => ({
  Label: ({ children, htmlFor }: { children: string; htmlFor: string }) => (
    <label htmlFor={htmlFor}>{children}</label>
  ),
}));

import { MakeOfferDialog } from "./make-offer-dialog";

afterEach(cleanup);

it("makes one offer when the button is tapped twice", async () => {
  const onOpenChange = vi.fn();
  createOffer.mockResolvedValue({});
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MakeOfferDialog
        listing={
          {
            id: "tent",
            sale: { price: 100, currency: "NZD" },
          } as ListingWithDetails
        }
        onOpenChange={onOpenChange}
        open
      />
    </QueryClientProvider>
  );
  const button = screen.getByRole("button", { name: "listings.submitOffer" });
  fireEvent.click(button);
  fireEvent.click(button);
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  expect(createOffer).toHaveBeenCalledTimes(1);
});
