import * as React from "react";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Label } from "../ui/label";

interface FormSelectProps {
	label?: string;
	error?: string;
	helperText?: string;
	placeholder?: string;
	options: Array<{ value: string; label: string }>;
	value?: string;
	onValueChange?: (value: string) => void;
	disabled?: boolean;
	required?: boolean;
	className?: string;
}

const FormSelect = React.forwardRef<HTMLButtonElement, FormSelectProps>(
	({ className, label, error, helperText, placeholder, options, value, onValueChange, disabled, required }, ref) => {
		const selectId = React.useId();

		return (
			<div className="space-y-2">
				{label && (
					<Label htmlFor={selectId} className="text-sm font-medium text-gray-700">
						{label}
						{required && <span className="text-red-500 ml-1">*</span>}
					</Label>
				)}
				<Select value={value} onValueChange={onValueChange} disabled={disabled}>
					<SelectTrigger
						ref={ref}
						id={selectId}
						className={cn(
							error && "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/50",
							className
						)}
						aria-invalid={error ? "true" : "false"}
						aria-describedby={
							error || helperText
								? `${selectId}-${error ? "error" : "description"}`
								: undefined
						}
					>
						<SelectValue placeholder={placeholder} />
					</SelectTrigger>
					<SelectContent>
						{options.map((option) => (
							<SelectItem key={option.value} value={option.value}>
								{option.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				{error && (
					<p
						id={`${selectId}-error`}
						className="text-sm text-red-600"
						role="alert"
					>
						{error}
					</p>
				)}
				{helperText && !error && (
					<p
						id={`${selectId}-description`}
						className="text-sm text-gray-500"
					>
						{helperText}
					</p>
				)}
			</div>
		);
	}
);

FormSelect.displayName = "FormSelect";

export { FormSelect }; 