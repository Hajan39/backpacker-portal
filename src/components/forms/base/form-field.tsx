import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";

interface FormFieldProps extends React.ComponentProps<typeof Input> {
	label?: string;
	error?: string;
	helperText?: string;
}

const FormField = React.forwardRef<HTMLInputElement, FormFieldProps>(
	({ className, label, error, helperText, id, ...props }, ref) => {
		const inputId = id || React.useId();

		return (
			<div className="space-y-2">
				{label && (
					<Label
						htmlFor={inputId}
						className="text-sm font-medium text-primary-800"
					>
						{label}
					</Label>
				)}
				<Input
					ref={ref}
					id={inputId}
					className={cn(
						error &&
							"border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50",
						className,
					)}
					aria-invalid={error ? "true" : "false"}
					aria-describedby={
						error || helperText
							? `${inputId}-${error ? "error" : "description"}`
							: undefined
					}
					{...props}
				/>
				{error && (
					<p
						id={`${inputId}-error`}
						className="text-sm text-red-600"
						role="alert"
					>
						{error}
					</p>
				)}
				{helperText && !error && (
					<p id={`${inputId}-description`} className="text-sm text-primary-600">
						{helperText}
					</p>
				)}
			</div>
		);
	},
);

FormField.displayName = "FormField";

export { FormField };
