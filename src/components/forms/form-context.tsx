import { cn } from "@lib/utils";
import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { Choice } from "@ui/choice";
import { Input } from "@ui/input";
import { Label } from "@ui/label";
import { NativeSelect } from "@ui/native-select";
import { Textarea as TextareaField } from "@ui/textarea";
import type { ComponentProps } from "react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

// Create form contexts
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

function FieldLabel({
  id,
  label,
  help,
  required,
}: {
  id: string;
  label?: string;
  help?: string;
  required?: boolean;
}) {
  return label ? (
    <Label
      className="font-medium text-foreground text-sm"
      help={help}
      htmlFor={id}
      required={required}
    >
      {label}
    </Label>
  ) : null;
}

const describedBy = (id: string, error?: string, helperText?: string) => {
  if (error) {
    return `${id}-error`;
  }
  return helperText ? `${id}-description` : undefined;
};

/** Under a field: what is wrong, or what changes while it is filled in. */
function FieldNotes({
  id,
  error,
  helperText,
}: {
  id: string;
  error?: string;
  helperText?: string;
}) {
  return (
    <>
      {error && (
        <p className="text-danger text-sm" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p className="text-muted-foreground text-sm" id={`${id}-description`}>
          {helperText}
        </p>
      )}
    </>
  );
}

// Pre-bound field components
function TextField({
  name,
  label,
  error,
  helperText,
  help,
  className,
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
  help?: string;
  className?: string;
} & Omit<ComponentProps<"input">, "name">) {
  const field = useFieldContext<string>();
  const inputId = useId();
  const finalId = props.id || inputId;
  const fieldError = field.state.meta.isTouched
    ? field.state.meta.errors?.[0]
    : undefined;
  const displayError = error || fieldError;

  return (
    <div className="space-y-2">
      <FieldLabel
        help={help}
        id={finalId}
        label={label}
        required={props.required}
      />
      <Input
        aria-describedby={describedBy(finalId, displayError, helperText)}
        aria-invalid={displayError ? "true" : "false"}
        className={className}
        id={finalId}
        name={name}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        value={field.state.value}
        {...props}
      />
      <FieldNotes error={displayError} helperText={helperText} id={finalId} />
    </div>
  );
}

function Textarea({
  name,
  label,
  error,
  helperText,
  help,
  className,
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
  help?: string;
  className?: string;
} & Omit<ComponentProps<"textarea">, "name">) {
  const field = useFieldContext<string>();
  const textareaId = useId();
  const finalId = props.id || textareaId;
  const fieldError = field.state.meta.isTouched
    ? field.state.meta.errors?.[0]
    : undefined;
  const displayError = error || fieldError;

  return (
    <div className="space-y-2">
      <FieldLabel
        help={help}
        id={finalId}
        label={label}
        required={props.required}
      />
      <TextareaField
        aria-describedby={describedBy(finalId, displayError, helperText)}
        aria-invalid={displayError ? "true" : "false"}
        className={className}
        id={finalId}
        name={name}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        value={field.state.value}
        {...props}
      />
      <FieldNotes error={displayError} helperText={helperText} id={finalId} />
    </div>
  );
}

function Select({
  name,
  label,
  options,
  error,
  helperText,
  help,
  className,
  ...props
}: {
  name: string;
  label?: string;
  options: Array<{ value: string; label: string }>;
  error?: string;
  helperText?: string;
  help?: string;
  className?: string;
} & Omit<ComponentProps<"select">, "name">) {
  const field = useFieldContext<string>();
  const selectId = useId();
  const finalId = props.id || selectId;
  const fieldError = field.state.meta.isTouched
    ? field.state.meta.errors?.[0]
    : undefined;
  const displayError = error || fieldError;

  return (
    <div className="space-y-2">
      <FieldLabel
        help={help}
        id={finalId}
        label={label}
        required={props.required}
      />
      <NativeSelect
        aria-describedby={describedBy(finalId, displayError, helperText)}
        aria-invalid={displayError ? "true" : "false"}
        className={className}
        id={finalId}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        value={field.state.value}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
      <FieldNotes error={displayError} helperText={helperText} id={finalId} />
    </div>
  );
}

/** A few answers, one tap each. For more than about nine use `Select`. */
function ChoiceField({
  name,
  optional,
  ...props
}: {
  name: string;
  label: string;
  help?: string;
  options: readonly { value: string; label: string }[];
  error?: string;
  required?: boolean;
  /** A second tap takes the answer back. */
  optional?: boolean;
}) {
  const field = useFieldContext<string>();
  return (
    <Choice
      name={name}
      onChange={field.handleChange}
      onClear={optional ? () => field.handleChange("") : undefined}
      value={field.state.value}
      {...props}
    />
  );
}

function Checkbox({
  name,
  label,
  error,
  helperText,
  help,
  className,
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
  help?: string;
  className?: string;
} & Omit<ComponentProps<"input">, "name" | "type">) {
  const field = useFieldContext<boolean>();
  const checkboxId = useId();
  const finalId = props.id || checkboxId;
  const fieldError = field.state.meta.isTouched
    ? field.state.meta.errors?.[0]
    : undefined;
  const displayError = error || fieldError;

  return (
    <div className="space-y-2">
      <div className="flex items-center space-x-2">
        <Input
          aria-describedby={describedBy(finalId, displayError, helperText)}
          aria-invalid={displayError ? "true" : "false"}
          checked={field.state.value}
          className={cn(
            "h-4 w-4 rounded border-input text-primary focus:ring-ring",
            displayError && "border-danger focus:ring-danger",
            className
          )}
          id={finalId}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.checked)}
          type="checkbox"
          {...props}
        />
        <div className="min-w-0 flex-1">
          <FieldLabel
            help={help}
            id={finalId}
            label={label}
            required={props.required}
          />
        </div>
      </div>
      <FieldNotes error={displayError} helperText={helperText} id={finalId} />
    </div>
  );
}

// Pre-bound field components
function ImagesUpload({
  name,
  label,
  error,
  helperText,
  help,
  className,
  maxFiles = 5,
  accept = "image/*",
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
  help?: string;
  className?: string;
  maxFiles?: number;
  accept?: string;
} & Omit<ComponentProps<"input">, "name" | "type" | "multiple">) {
  const field = useFieldContext<File[]>();
  const inputId = useId();
  const finalId = props.id || inputId;
  const fieldError = field.state.meta.isTouched
    ? field.state.meta.errors?.[0]
    : undefined;
  const displayError = error || fieldError;

  return (
    <div className="space-y-2">
      <FieldLabel
        help={help}
        id={finalId}
        label={label}
        required={props.required}
      />
      <input
        accept={accept}
        aria-describedby={describedBy(finalId, displayError, helperText)}
        aria-invalid={displayError ? "true" : "false"}
        className={cn(
          "block w-full text-muted-foreground text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-white hover:file:bg-primary",
          displayError &&
            "border-danger focus-visible:border-danger focus-visible:ring-danger/50",
          className
        )}
        id={finalId}
        multiple
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          field.handleChange(files.slice(0, maxFiles));
        }}
        type="file"
        {...props}
      />
      <FieldNotes error={displayError} helperText={helperText} id={finalId} />
    </div>
  );
}

function Button({
  children,
  className,
  onClick,
  type = "button",
  ...props
}: {
  children?: React.ReactNode;
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
} & Omit<ComponentProps<"button">, "type" | "onClick">) {
  return (
    <button
      className={cn(
        "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border bg-background px-4 py-2 font-medium text-sm shadow-xs outline-none transition-all hover:bg-muted-strong hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      onClick={onClick}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
}

function SubmitButton({
  children,
  className,
  loading,
  ...props
}: {
  children?: React.ReactNode;
  className?: string;
  loading?: boolean;
} & Omit<ComponentProps<"button">, "type">) {
  const { t } = useTranslation();
  return (
    <button
      className={cn(
        "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground text-sm shadow-xs outline-none transition-all hover:bg-primary-hover focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      disabled={loading}
      type="submit"
      {...props}
    >
      {loading ? t("common.submitting", "Submitting...") : children}
    </button>
  );
}

function CancelButton({
  children,
  onClick,
  className,
  ...props
}: {
  children?: React.ReactNode;
  onClick?: () => void;
  className?: string;
} & Omit<ComponentProps<"button">, "type" | "onClick">) {
  return (
    <button
      className={cn(
        "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border bg-background px-4 py-2 font-medium text-sm shadow-xs outline-none transition-all hover:bg-muted-strong hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        className
      )}
      onClick={onClick}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}

// Create the custom form hook with pre-bound components
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    Textarea,
    Select,
    Choice: ChoiceField,
    Checkbox,
    ImagesUpload,
  },
  formComponents: {
    Button,
    SubmitButton,
    CancelButton,
  },
});
