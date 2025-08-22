import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Input } from "../input";

describe("Input", () => {
	it("renders input correctly", () => {
		render(<Input placeholder="Enter text" />);
		
		const input = screen.getByPlaceholderText("Enter text");
		expect(input).toBeInTheDocument();
	});

	it("handles value changes", () => {
		const handleChange = vi.fn();
		render(<Input onChange={handleChange} />);
		
		const input = screen.getByRole("textbox");
		fireEvent.change(input, { target: { value: "test value" } });
		
		expect(handleChange).toHaveBeenCalled();
	});

	it("can be disabled", () => {
		render(<Input disabled placeholder="Disabled input" />);
		
		const input = screen.getByPlaceholderText("Disabled input");
		expect(input).toBeDisabled();
	});

	it("supports different types", () => {
		const { rerender } = render(<Input type="text" />);
		let input = screen.getByRole("textbox");
		expect(input).toHaveAttribute("type", "text");

		rerender(<Input type="email" />);
		input = screen.getByRole("textbox");
		expect(input).toHaveAttribute("type", "email");

		rerender(<Input type="password" />);
		input = screen.getByDisplayValue("");
		expect(input).toHaveAttribute("type", "password");

		rerender(<Input type="number" />);
		input = screen.getByRole("spinbutton");
		expect(input).toHaveAttribute("type", "number");
	});

	it("applies custom className", () => {
		render(<Input className="custom-input" />);
		
		const input = screen.getByRole("textbox");
		expect(input).toHaveClass("custom-input");
	});

	it("forwards ref correctly", () => {
		const ref = vi.fn();
		render(<Input ref={ref} />);
		
		expect(ref).toHaveBeenCalled();
	});

	it("supports required attribute", () => {
		render(<Input required />);
		
		const input = screen.getByRole("textbox");
		expect(input).toBeRequired();
	});

	it("supports controlled value", () => {
		const { rerender } = render(<Input value="initial value" readOnly />);
		let input = screen.getByDisplayValue("initial value");
		expect(input).toHaveValue("initial value");

		rerender(<Input value="updated value" readOnly />);
		input = screen.getByDisplayValue("updated value");
		expect(input).toHaveValue("updated value");
	});

	it("handles focus and blur events", () => {
		const handleFocus = vi.fn();
		const handleBlur = vi.fn();
		render(<Input onFocus={handleFocus} onBlur={handleBlur} />);
		
		const input = screen.getByRole("textbox");
		
		fireEvent.focus(input);
		expect(handleFocus).toHaveBeenCalled();
		
		fireEvent.blur(input);
		expect(handleBlur).toHaveBeenCalled();
	});

	it("supports maxLength attribute", () => {
		render(<Input maxLength={10} />);
		
		const input = screen.getByRole("textbox");
		expect(input).toHaveAttribute("maxLength", "10");
	});
});
