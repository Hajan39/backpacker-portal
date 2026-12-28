import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { useAppForm } from "../forms/form-context";
import { Label } from "./label";

const marked = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-slot="required-mark"]')].map((mark) => {
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    return mark.closest("label")?.textContent;
  });

it("marks a required field and keeps its name", () => {
  const { container } = render(
    <>
      <Label htmlFor="a" required>
        Name
      </Label>
      <input id="a" required />
      <Label htmlFor="b">Note</Label>
      <input id="b" />
    </>
  );
  expect(marked(container)).toEqual(["Name"]);
  expect(screen.getByRole("textbox", { name: "Name" }).id).toBe("a");
});

function Fields({ required }: { required: boolean }) {
  const form = useAppForm({
    defaultValues: { text: "", long: "", choice: "", agreed: false },
  });
  const props = (name: string) => ({ label: name, name, required });
  return (
    <>
      <form.AppField name="text">
        {(field) => <field.TextField {...props("text")} />}
      </form.AppField>
      <form.AppField name="long">
        {(field) => <field.Textarea {...props("long")} />}
      </form.AppField>
      <form.AppField name="choice">
        {(field) => <field.Select {...props("choice")} options={[]} />}
      </form.AppField>
      <form.AppField name="agreed">
        {(field) => <field.Checkbox {...props("agreed")} />}
      </form.AppField>
    </>
  );
}

it("marks every shared field that is required, and no other", () => {
  const names = ["text", "long", "choice", "agreed"];
  const { container, rerender } = render(<Fields required />);
  expect(marked(container)).toEqual(names);
  for (const name of names) {
    expect(screen.getByLabelText(name, { exact: true })).toHaveProperty(
      "required",
      true
    );
  }
  rerender(<Fields required={false} />);
  expect(marked(container)).toEqual([]);
});
