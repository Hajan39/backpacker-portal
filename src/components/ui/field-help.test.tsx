import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Notice } from "@/components/common/notice";
import { Choice } from "./choice";
import { Label } from "./label";

vi.mock("react-i18next", () => ({
  useTranslation: (ns?: string) => ({
    t: (key: string) => (ns === "help" ? `text of ${key}` : key),
  }),
}));

// jsdom has no layout, so the popover has nothing to watch.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
);

it("tells what belongs in the field after a tap on the question mark", async () => {
  render(
    <>
      <Label help="stay.title" htmlFor="heading">
        Heading
      </Label>
      <input id="heading" />
    </>
  );
  // The question mark is not a part of the name of the field.
  expect(screen.getByLabelText("Heading").id).toBe("heading");
  expect(screen.queryByText("text of stay.title")).toBeNull();
  const help = screen.getByRole("button", { name: "common.fieldHelp" });
  expect(help).toHaveAccessibleDescription("Heading");
  fireEvent.click(help);
  expect(await screen.findByText("text of stay.title")).toBeTruthy();
});

const OPTIONS = [
  { value: "room", label: "Room" },
  { value: "tent", label: "Tent" },
];

it("chooses with one tap and names the group", () => {
  const onChange = vi.fn();
  render(
    <Choice
      label="Place"
      name="place"
      onChange={onChange}
      options={OPTIONS}
      value="room"
    />
  );
  const group = screen.getByRole("group", { name: /Place/ });
  expect(screen.getByRole("radio", { name: "Room" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Tent" }));
  expect(onChange).toHaveBeenCalledWith("tent");
  expect(group.contains(screen.getByRole("radio", { name: "Tent" }))).toBe(
    true
  );
});

it("lets an optional choice go with a second tap", () => {
  const onClear = vi.fn();
  render(
    <Choice
      label="Place"
      name="place"
      onChange={vi.fn()}
      onClear={onClear}
      options={OPTIONS}
      value="room"
    />
  );
  fireEvent.click(screen.getByRole("radio", { name: "Room" }));
  expect(onClear).toHaveBeenCalledOnce();
});

it("shows a notice without a picture and passes its role on", () => {
  render(
    <Notice role="alert" title="Stop" tone="danger">
      It did not work.
    </Notice>
  );
  const notice = screen.getByRole("alert");
  expect(notice).toHaveTextContent("StopIt did not work.");
  expect(notice.querySelector("svg")).toBeNull();
});
