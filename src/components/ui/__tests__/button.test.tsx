import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button";

describe("Button", () => {
	it("renders button with text", () => {
		render(<Button>Click me</Button>);
		
		const button = screen.getByRole("button", { name: "Click me" });
		expect(button).toBeInTheDocument();
	});

	it("handles click events", () => {
		const handleClick = vi.fn();
		render(<Button onClick={handleClick}>Click me</Button>);
		
		const button = screen.getByRole("button", { name: "Click me" });
		fireEvent.click(button);
		
		expect(handleClick).toHaveBeenCalledTimes(1);
	});

	it("can be disabled", () => {
		render(<Button disabled>Disabled button</Button>);
		
		const button = screen.getByRole("button", { name: "Disabled button" });
		expect(button).toBeDisabled();
	});

	it("applies custom className", () => {
		render(<Button className="custom-class">Button</Button>);
		
		const button = screen.getByRole("button", { name: "Button" });
		expect(button).toHaveClass("custom-class");
	});

	it("supports different variants", () => {
		const { rerender } = render(<Button variant="default">Default</Button>);
		let button = screen.getByRole("button", { name: "Default" });
		expect(button).toBeInTheDocument();

		rerender(<Button variant="destructive">Destructive</Button>);
		button = screen.getByRole("button", { name: "Destructive" });
		expect(button).toBeInTheDocument();

		rerender(<Button variant="outline">Outline</Button>);
		button = screen.getByRole("button", { name: "Outline" });
		expect(button).toBeInTheDocument();

		rerender(<Button variant="secondary">Secondary</Button>);
		button = screen.getByRole("button", { name: "Secondary" });
		expect(button).toBeInTheDocument();

		rerender(<Button variant="ghost">Ghost</Button>);
		button = screen.getByRole("button", { name: "Ghost" });
		expect(button).toBeInTheDocument();

		rerender(<Button variant="link">Link</Button>);
		button = screen.getByRole("button", { name: "Link" });
		expect(button).toBeInTheDocument();
	});

	it("supports different sizes", () => {
		const { rerender } = render(<Button size="default">Default</Button>);
		let button = screen.getByRole("button", { name: "Default" });
		expect(button).toBeInTheDocument();

		rerender(<Button size="sm">Small</Button>);
		button = screen.getByRole("button", { name: "Small" });
		expect(button).toBeInTheDocument();

		rerender(<Button size="lg">Large</Button>);
		button = screen.getByRole("button", { name: "Large" });
		expect(button).toBeInTheDocument();

		rerender(<Button size="icon">Icon</Button>);
		button = screen.getByRole("button", { name: "Icon" });
		expect(button).toBeInTheDocument();
	});

	it("forwards ref correctly", () => {
		const ref = vi.fn();
		render(<Button ref={ref}>Button with ref</Button>);
		
		expect(ref).toHaveBeenCalled();
	});

	it("supports type attribute", () => {
		render(<Button type="submit">Submit</Button>);
		
		const button = screen.getByRole("button", { name: "Submit" });
		expect(button).toHaveAttribute("type", "submit");
	});

	it("renders without asChild prop", () => {
		render(<Button>Regular Button</Button>);
		
		const button = screen.getByRole("button", { name: "Regular Button" });
		expect(button).toBeInTheDocument();
	});
});
