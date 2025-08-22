import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "../badge";

describe("Badge", () => {
	it("renders badge with text", () => {
		render(<Badge>Test Badge</Badge>);
		
		const badge = screen.getByText("Test Badge");
		expect(badge).toBeInTheDocument();
	});

	it("applies custom className", () => {
		render(<Badge className="custom-badge">Badge</Badge>);
		
		const badge = screen.getByText("Badge");
		expect(badge).toHaveClass("custom-badge");
	});

	it("supports different variants", () => {
		const { rerender } = render(<Badge variant="default">Default</Badge>);
		let badge = screen.getByText("Default");
		expect(badge).toBeInTheDocument();

		rerender(<Badge variant="secondary">Secondary</Badge>);
		badge = screen.getByText("Secondary");
		expect(badge).toBeInTheDocument();

		rerender(<Badge variant="destructive">Destructive</Badge>);
		badge = screen.getByText("Destructive");
		expect(badge).toBeInTheDocument();

		rerender(<Badge variant="outline">Outline</Badge>);
		badge = screen.getByText("Outline");
		expect(badge).toBeInTheDocument();
	});

	it("renders with different content types", () => {
		const { rerender } = render(<Badge>Simple text</Badge>);
		expect(screen.getByText("Simple text")).toBeInTheDocument();

		rerender(
			<Badge>
				<span>Complex content</span>
			</Badge>
		);
		expect(screen.getByText("Complex content")).toBeInTheDocument();

		rerender(<Badge>123</Badge>);
		expect(screen.getByText("123")).toBeInTheDocument();
	});

	it("handles empty content", () => {
		render(<Badge data-testid="empty-badge"></Badge>);
		
		const badge = screen.getByTestId("empty-badge");
		expect(badge).toBeInTheDocument();
		expect(badge).toBeEmptyDOMElement();
	});

	it("supports multiple badges", () => {
		render(
			<div>
				<Badge variant="default">Badge 1</Badge>
				<Badge variant="secondary">Badge 2</Badge>
				<Badge variant="destructive">Badge 3</Badge>
			</div>
		);
		
		expect(screen.getByText("Badge 1")).toBeInTheDocument();
		expect(screen.getByText("Badge 2")).toBeInTheDocument();
		expect(screen.getByText("Badge 3")).toBeInTheDocument();
	});

	it("preserves HTML attributes", () => {
		render(
			<Badge 
				data-testid="badge-with-attrs" 
				title="Badge tooltip"
				role="status"
			>
				Attributed Badge
			</Badge>
		);
		
		const badge = screen.getByTestId("badge-with-attrs");
		expect(badge).toHaveAttribute("title", "Badge tooltip");
		expect(badge).toHaveAttribute("role", "status");
	});
});
