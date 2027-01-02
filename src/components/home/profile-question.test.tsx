import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";

const user = vi.hoisted(() => ({
  profile: null as {
    display_name: string;
    is_visible_in_community: boolean | null;
  } | null,
  updateProfile: vi.fn(),
}));
vi.mock("@/contexts/user/user-context", () => ({ useUser: () => user }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import { ProfileQuestion } from "./profile-question";

const show = (visible: boolean | null, name = "Jana") => {
  user.profile = { display_name: name, is_visible_in_community: visible };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfileQuestion />
    </QueryClientProvider>
  );
};

afterEach(() => {
  cleanup();
  user.updateProfile.mockReset();
});

it.each([
  ["profile.show", true],
  ["profile.hide", false],
])("saves the answer %s", async (name, visible) => {
  show(null);
  fireEvent.click(screen.getByRole("button", { name }));
  await waitFor(() =>
    expect(user.updateProfile).toHaveBeenCalledWith({
      display_name: "Jana",
      is_visible_in_community: visible,
    })
  );
});

it.each([true, false])("does not ask whoever answered %s", (visible) => {
  show(visible);
  expect(screen.queryByTestId("profile-question")).toBeNull();
});

it("says when the answer was not saved", async () => {
  user.updateProfile.mockRejectedValue(new Error("down"));
  show(null);
  fireEvent.click(screen.getByRole("button", { name: "profile.show" }));
  expect(await screen.findByRole("alert")).toBeDefined();
});

it("publishes nobody without a name", async () => {
  show(null, "");
  fireEvent.click(screen.getByRole("button", { name: "profile.show" }));
  const field = screen.getByRole("textbox", {
    name: "translation:profile.displayName",
  });
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(user.updateProfile).not.toHaveBeenCalled();

  fireEvent.change(field, { target: { value: "Alex" } });
  fireEvent.click(screen.getByRole("button", { name: "profile.show" }));
  await waitFor(() =>
    expect(user.updateProfile).toHaveBeenCalledWith({
      display_name: "Alex",
      is_visible_in_community: true,
    })
  );
});

it("lets somebody stay hidden without a name", async () => {
  show(null, "");
  fireEvent.click(screen.getByRole("button", { name: "profile.hide" }));
  await waitFor(() =>
    expect(user.updateProfile).toHaveBeenCalledWith({
      is_visible_in_community: false,
    })
  );
});

it("says that a ride shows the name of its driver", () => {
  show(null);
  expect(screen.getByText("profile.rides")).toBeDefined();
});
