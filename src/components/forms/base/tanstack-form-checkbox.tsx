import * as React from "react";
import { cn } from "@/lib/utils";
import { Checkbox } from "../../ui/checkbox";
import { Label } from "../../ui/label";

interface FormCheckboxProps
	extends Omit<
		React.ComponentProps<typeof Checkbox>,
		"checked" | "onCheckedChange"
	> {
	label?: string;
	error?: string;
	helperText?: string;
	field: {
		state: {
			value: boolean;
			meta: {
				errors?: string[];
				isTouched?: boolean;
			};
		};
		handleChange: (value: boolean) => void;
		handleBlur: () => void;
	};
}

const TanStackFormCheckbox = React.forwardRef<
	HTMLButtonElement,
	FormCheckboxProps
>(({ className, label, error, helperText, field, id, ...props }, ref) => {
	const checkboxId = id || React.useId();
	const fieldError = field.state.meta.isTouched
		? field.state.meta.errors?.[0]
		: undefined;
	const displayError = error || fieldError;

	return (
		<div className="space-y-2">
			<div className="flex items-center space-x-2">
				<Checkbox
					ref={ref}
					id={checkboxId}
					className={cn(displayError && "border-red-500", className)}
					checked={field.state.value}
					onCheckedChange={(checked) => field.handleChange(checked as boolean)}
					onBlur={field.handleBlur}
					{...props}
				/>
				{label && (
					<Label
						htmlFor={checkboxId}
						className="text-sm font-medium text-primary-800 cursor-pointer"
					>
						{label}
					</Label>
				)}
			</div>
			{displayError && (
				<p
					id={`${checkboxId}-error`}
					className="text-sm text-red-600"
					role="alert"
				>
					{displayError}
				</p>
			)}
			{helperText && !displayError && (
				<p id={`${checkboxId}-description`} className="text-sm text-gray-500">
					{helperText}
				</p>
			)}
		</div>
	);
});

TanStackFormCheckbox.displayName = "TanStackFormCheckbox";

export { TanStackFormCheckbox };
