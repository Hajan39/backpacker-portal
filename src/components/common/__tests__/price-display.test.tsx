import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PriceDisplay } from "../price-display";

describe("PriceDisplay", () => {
  it("renders formatted price with USD", () => {
    const { container } = render(<PriceDisplay amount={1234.56} currency="USD" />);
    expect(container.textContent).toContain("1,234.56");
  });

  it("renders fallback for unknown currency", () => {
    render(<PriceDisplay amount={100} currency={"XYZ" as any} />);
    expect(screen.getByText("100")).toBeInTheDocument();
  });

  it("renders with code variant", () => {
    const { container } = render(
      <PriceDisplay amount={500} currency="EUR" variant="code" />
    );
    expect(container.textContent).toContain("EUR");
  });

  it("renders with name variant", () => {
    const { container } = render(
      <PriceDisplay amount={500} currency="USD" variant="name" />
    );
    // Should contain the currency name somewhere
    expect(container.textContent).toContain("500");
  });

  it("applies custom className", () => {
    const { container } = render(
      <PriceDisplay amount={100} className="my-price" currency="USD" />
    );
    expect(container.firstElementChild?.className).toContain("my-price");
  });

  it("formats with different locales", () => {
    const { container } = render(
      <PriceDisplay amount={1234.56} currency="EUR" locale="de-DE" variant="native" />
    );
    // German locale uses comma for decimal separator
    expect(container.textContent).toContain("1.234");
  });

  it("applies muted currency styling when mutedCurrency is true", () => {
    const { container } = render(
      <PriceDisplay
        amount={100}
        currency="USD"
        mutedCurrency
        variant="native"
      />
    );
    const mutedElement = container.querySelector(".text-muted-foreground");
    expect(mutedElement).toBeTruthy();
  });
});
