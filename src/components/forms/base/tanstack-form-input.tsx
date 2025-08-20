import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";

interface FormInputProps extends React.ComponentProps<typeof Input> {
	label?: string;
	error?: string;
	helperText?: string;
	field: {
		state: {
			value: string;
			meta: {
				errors?: string[];
				isTouched?: boolean;
			};
		};
		handleChange: (value: string) => void;
		handleBlur: () => void;
	};
}

const TanStackFormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
	({ className, label, error, helperText, field, id, ...props }, ref) => {
		const inputId = id || React.useId();
		const fieldError = field.state.meta.isTouched
			? field.state.meta.errors?.[0]
			: undefined;
		const displayError = error || fieldError;

		return (
			<div className="space-y-2">
				{label && (
					<Label
						htmlFor={inputId}
						className="text-sm font-medium text-gray-700"
					>
						{label}
					</Label>
				)}
				<Input
					ref={ref}
					id={inputId}
					className={cn(
						displayError &&
							"border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50",
						className,
					)}
					aria-invalid={displayError ? "true" : "false"}
					aria-describedby={
						displayError || helperText
							? `${inputId}-${displayError ? "error" : "description"}`
							: undefined
					}
					value={field.state.value}
					onChange={(e) => field.handleChange(e.target.value)}
					onBlur={field.handleBlur}
					{...props}
				/>
				{displayError && (
					<p
						id={`${inputId}-error`}
						className="text-sm text-red-600"
						role="alert"
					>
						{displayError}
					</p>
				)}
				{helperText && !displayError && (
					<p id={`${inputId}-description`} className="text-sm text-gray-500">
						{helperText}
					</p>
				)}
			</div>
		);
	},
);

TanStackFormInput.displayName = "TanStackFormInput";

export { TanStackFormInput };
