import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { OwnBook } from "../own-book";

it("shows Czech readers the book and says it is an advert", () => {
  render(<OwnBook language="cs" />);
  expect(screen.getByText("Reklama na naši knihu")).toBeInTheDocument();
  for (const link of screen.getAllByRole("link")) {
    expect(new URL(link.getAttribute("href") ?? "").hostname).toBe(
      "svetzamalo.cz"
    );
  }
});

it("does not offer a Czech book to anybody else", () => {
  const { container } = render(<OwnBook language="de" />);
  expect(container).toBeEmptyDOMElement();
});
