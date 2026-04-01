import { fireEvent, render, screen } from "@testing-library/react";
import { Search } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { EmptyState } from "../empty-state";

describe("EmptyState", () => {
  it("renders title and description", () => {
    render(
      <EmptyState
        description="Try a different search term"
        icon={Search}
        title="No results found"
      />
    );
    expect(screen.getByText("No results found")).toBeInTheDocument();
    expect(
      screen.getByText("Try a different search term")
    ).toBeInTheDocument();
  });

  it("renders icon", () => {
    const { container } = render(
      <EmptyState
        description="Nothing here"
        icon={Search}
        title="Empty"
      />
    );
    expect(container.querySelector("svg")).toBeTruthy();
  });

  it("renders action button when provided", () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        action={{ label: "Create New", onClick }}
        description="Get started"
        icon={Search}
        title="No items"
      />
    );
    const button = screen.getByText("Create New");
    expect(button).toBeInTheDocument();
  });

  it("calls action onClick when button clicked", () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        action={{ label: "Create New", onClick }}
        description="Get started"
        icon={Search}
        title="No items"
      />
    );
    fireEvent.click(screen.getByText("Create New"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not render button when no action provided", () => {
    render(
      <EmptyState
        description="Nothing"
        icon={Search}
        title="Empty"
      />
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("applies custom className", () => {
    const { container } = render(
      <EmptyState
        className="my-custom-class"
        description="Nothing"
        icon={Search}
        title="Empty"
      />
    );
    expect(container.firstElementChild?.className).toContain(
      "my-custom-class"
    );
  });
});
