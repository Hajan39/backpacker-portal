import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LoadingSpinner } from "../loading-spinner";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (_key: string, fallback: string) => fallback,
  }),
}));

describe("LoadingSpinner", () => {
  it("renders with default medium size", () => {
    const { container } = render(<LoadingSpinner />);
    const spinner = container.firstElementChild;
    expect(spinner).toBeTruthy();
    expect(spinner?.className).toContain("h-8");
    expect(spinner?.className).toContain("w-8");
  });

  it("renders small size", () => {
    const { container } = render(<LoadingSpinner size="sm" />);
    const spinner = container.firstElementChild;
    expect(spinner?.className).toContain("h-4");
    expect(spinner?.className).toContain("w-4");
  });

  it("renders large size", () => {
    const { container } = render(<LoadingSpinner size="lg" />);
    const spinner = container.firstElementChild;
    expect(spinner?.className).toContain("h-12");
    expect(spinner?.className).toContain("w-12");
  });

  it("includes screen reader text", () => {
    render(<LoadingSpinner />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("applies animate-spin class", () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.firstElementChild?.className).toContain("animate-spin");
  });

  it("passes through additional className", () => {
    const { container } = render(<LoadingSpinner className="my-custom" />);
    expect(container.firstElementChild?.className).toContain("my-custom");
  });

  it("passes through additional props", () => {
    const { container } = render(
      <LoadingSpinner data-testid="spinner" />
    );
    expect(container.querySelector("[data-testid='spinner']")).toBeTruthy();
  });
});
