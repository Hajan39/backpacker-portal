import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "../../ui/label";

interface FormSelectOption {
	value: string;
	label: string;
}

interface FormSelectProps
	extends Omit<React.ComponentProps<"select">, "value" | "onChange"> {
	label?: string;
	error?: string;
	helperText?: string;
	options: FormSelectOption[];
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

const TanStackFormSelect = React.forwardRef<HTMLSelectElement, FormSelectProps>(
	(
		{ className, label, error, helperText, options, field, id, ...props },
		ref,
	) => {
		const selectId = id || React.useId();
		const fieldError = field.state.meta.isTouched
			? field.state.meta.errors?.[0]
			: undefined;
		const displayError = error || fieldError;

		return (
			<div className="space-y-2">
				{label && (
					<Label
						htmlFor={selectId}
						className="text-sm font-medium text-gray-700"
					>
						{label}
					</Label>
				)}
				<select
					ref={ref}
					id={selectId}
					className={cn(
						"w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500",
						displayError &&
							"border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50",
						className,
					)}
					aria-invalid={displayError ? "true" : "false"}
					aria-describedby={
						displayError || helperText
							? `${selectId}-${displayError ? "error" : "description"}`
							: undefined
					}
					value={field.state.value}
					onChange={(e) => field.handleChange(e.target.value)}
					onBlur={field.handleBlur}
					{...props}
				>
					{options.map((option) => (
						<option key={option.value} value={option.value}>
							{option.label}
						</option>
					))}
				</select>
				{displayError && (
					<p
						id={`${selectId}-error`}
						className="text-sm text-red-600"
						role="alert"
					>
						{displayError}
					</p>
				)}
				{helperText && !displayError && (
					<p id={`${selectId}-description`} className="text-sm text-gray-500">
						{helperText}
					</p>
				)}
			</div>
		);
	},
);

TanStackFormSelect.displayName = "TanStackFormSelect";

export { TanStackFormSelect };
