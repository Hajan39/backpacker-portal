import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../card";

describe("Card Components", () => {
	describe("Card", () => {
		it("renders card correctly", () => {
			render(<Card data-testid="card">Card content</Card>);
			
			const card = screen.getByTestId("card");
			expect(card).toBeInTheDocument();
			expect(card).toHaveTextContent("Card content");
		});

		it("applies custom className", () => {
			render(<Card className="custom-card" data-testid="card">Content</Card>);
			
			const card = screen.getByTestId("card");
			expect(card).toHaveClass("custom-card");
		});
	});

	describe("CardHeader", () => {
		it("renders card header correctly", () => {
			render(<CardHeader data-testid="card-header">Header content</CardHeader>);
			
			const header = screen.getByTestId("card-header");
			expect(header).toBeInTheDocument();
			expect(header).toHaveTextContent("Header content");
		});

		it("applies custom className", () => {
			render(<CardHeader className="custom-header" data-testid="card-header">Header</CardHeader>);
			
			const header = screen.getByTestId("card-header");
			expect(header).toHaveClass("custom-header");
		});
	});

	describe("CardTitle", () => {
		it("renders card title correctly", () => {
			render(<CardTitle>Card Title</CardTitle>);
			
			const title = screen.getByText("Card Title");
			expect(title).toBeInTheDocument();
		});

		it("applies custom className", () => {
			render(<CardTitle className="custom-title">Title</CardTitle>);
			
			const title = screen.getByText("Title");
			expect(title).toHaveClass("custom-title");
		});
	});

	describe("CardDescription", () => {
		it("renders card description correctly", () => {
			render(<CardDescription>Card description text</CardDescription>);
			
			const description = screen.getByText("Card description text");
			expect(description).toBeInTheDocument();
		});

		it("applies custom className", () => {
			render(<CardDescription className="custom-description">Description</CardDescription>);
			
			const description = screen.getByText("Description");
			expect(description).toHaveClass("custom-description");
		});
	});

	describe("CardContent", () => {
		it("renders card content correctly", () => {
			render(<CardContent data-testid="card-content">Main content</CardContent>);
			
			const content = screen.getByTestId("card-content");
			expect(content).toBeInTheDocument();
			expect(content).toHaveTextContent("Main content");
		});

		it("applies custom className", () => {
			render(<CardContent className="custom-content" data-testid="card-content">Content</CardContent>);
			
			const content = screen.getByTestId("card-content");
			expect(content).toHaveClass("custom-content");
		});
	});

	describe("CardFooter", () => {
		it("renders card footer correctly", () => {
			render(<CardFooter data-testid="card-footer">Footer content</CardFooter>);
			
			const footer = screen.getByTestId("card-footer");
			expect(footer).toBeInTheDocument();
			expect(footer).toHaveTextContent("Footer content");
		});

		it("applies custom className", () => {
			render(<CardFooter className="custom-footer" data-testid="card-footer">Footer</CardFooter>);
			
			const footer = screen.getByTestId("card-footer");
			expect(footer).toHaveClass("custom-footer");
		});
	});

	describe("Complete Card", () => {
		it("renders complete card structure", () => {
			render(
				<Card data-testid="complete-card">
					<CardHeader>
						<CardTitle>Test Card Title</CardTitle>
						<CardDescription>Test card description</CardDescription>
					</CardHeader>
					<CardContent>
						<p>This is the main content of the card.</p>
					</CardContent>
					<CardFooter>
						<button type="button">Action Button</button>
					</CardFooter>
				</Card>
			);
			
			expect(screen.getByTestId("complete-card")).toBeInTheDocument();
			expect(screen.getByText("Test Card Title")).toBeInTheDocument();
			expect(screen.getByText("Test card description")).toBeInTheDocument();
			expect(screen.getByText("This is the main content of the card.")).toBeInTheDocument();
			expect(screen.getByRole("button", { name: "Action Button" })).toBeInTheDocument();
		});
	});
});
