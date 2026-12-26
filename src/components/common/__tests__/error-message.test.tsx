import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorMessage } from "../error-message";

describe("ErrorMessage", () => {
	it("renders error message correctly", () => {
		render(<ErrorMessage message="Something went wrong" />);
		
		expect(screen.getByText("Something went wrong")).toBeInTheDocument();
		expect(screen.getByRole("alert")).toBeInTheDocument();
	});

	it("displays warning icon", () => {
		render(<ErrorMessage message="Error message" />);
		
		expect(screen.getByRole("alert").querySelector("svg")).toBeInTheDocument();
	});

	it("applies custom className", () => {
		render(<ErrorMessage message="Error" className="custom-error" />);
		
		const alert = screen.getByRole("alert");
		expect(alert).toHaveClass("custom-error");
	});

	it("shows dismiss button when onDismiss is provided", () => {
		const handleDismiss = vi.fn();
		render(<ErrorMessage message="Error" onDismiss={handleDismiss} />);
		
		const dismissButton = screen.getByLabelText("Dismiss error");
		expect(dismissButton).toBeInTheDocument();
		expect(dismissButton.querySelector("svg")).toBeInTheDocument();
	});

	it("does not show dismiss button when onDismiss is not provided", () => {
		render(<ErrorMessage message="Error" />);
		
		const dismissButton = screen.queryByLabelText("Dismiss error");
		expect(dismissButton).not.toBeInTheDocument();
	});

	it("calls onDismiss when dismiss button is clicked", () => {
		const handleDismiss = vi.fn();
		render(<ErrorMessage message="Error" onDismiss={handleDismiss} />);
		
		const dismissButton = screen.getByLabelText("Dismiss error");
		fireEvent.click(dismissButton);
		
		expect(handleDismiss).toHaveBeenCalledTimes(1);
	});

	it("has proper accessibility attributes", () => {
		render(<ErrorMessage message="Error message" />);
		
		const alert = screen.getByRole("alert");
		expect(alert).toBeInTheDocument();
		
		const dismissButton = screen.queryByLabelText("Dismiss error");
		if (dismissButton) {
			expect(dismissButton).toHaveAttribute("type", "button");
		}
	});

	it("renders with long error messages", () => {
		const longMessage = "This is a very long error message that should wrap properly and still be readable to the user";
		render(<ErrorMessage message={longMessage} />);
		
		expect(screen.getByText(longMessage)).toBeInTheDocument();
	});

	it("handles empty message gracefully", () => {
		render(<ErrorMessage message="" />);
		
		const alert = screen.getByRole("alert");
		expect(alert).toBeInTheDocument();
		// Empty message still shows warning icon
		expect(alert.querySelector("svg")).toBeInTheDocument();
	});

	it("applies default styling classes", () => {
		render(<ErrorMessage message="Error" />);
		
		const alert = screen.getByRole("alert");
		expect(alert).toHaveClass("rounded-md", "border", "border-danger-line", "bg-danger-soft", "p-4");
	});
});
