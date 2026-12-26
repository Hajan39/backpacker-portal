import { cn } from "@lib/utils";
import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { Label } from "@ui/label";
import type { ComponentProps } from "react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

// Create form contexts
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

// Pre-bound field components
function TextField({
  name,
  label,
  error,
  helperText,
  className,
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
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
      {label && (
        <Label
          className="font-medium text-foreground text-sm"
          htmlFor={finalId}
        >
          {label}
        </Label>
      )}
      <input
        aria-describedby={
          displayError || helperText
            ? `${finalId}-${displayError ? "error" : "description"}`
            : undefined
        }
        aria-invalid={displayError ? "true" : "false"}
        className={cn(
          "flex h-11 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none transition-[color,box-shadow] selection:bg-primary selection:text-primary-foreground file:inline-flex file:border-0 file:bg-transparent file:font-medium file:text-foreground file:text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm dark:bg-input/30",
          displayError &&
            "border-danger focus-visible:border-danger focus-visible:ring-danger/50",
          className
        )}
        id={finalId}
        name={name}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        value={field.state.value}
        {...props}
      />
      {displayError && (
        <p className="text-danger text-sm" id={`${finalId}-error`} role="alert">
          {displayError}
        </p>
      )}
      {helperText && !displayError && (
        <p
          className="text-muted-foreground text-sm"
          id={`${finalId}-description`}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

function Textarea({
  name,
  label,
  error,
  helperText,
  className,
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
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
      {label && (
        <Label
          className="font-medium text-foreground text-sm"
          htmlFor={finalId}
        >
          {label}
        </Label>
      )}
      <textarea
        aria-describedby={
          displayError || helperText
            ? `${finalId}-${displayError ? "error" : "description"}`
            : undefined
        }
        aria-invalid={displayError ? "true" : "false"}
        className={cn(
          "w-full rounded-lg border border-input px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring",
          displayError &&
            "border-danger focus-visible:border-danger focus-visible:ring-danger/50",
          className
        )}
        id={finalId}
        name={name}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        value={field.state.value}
        {...props}
      />
      {displayError && (
        <p className="text-danger text-sm" id={`${finalId}-error`} role="alert">
          {displayError}
        </p>
      )}
      {helperText && !displayError && (
        <p
          className="text-muted-foreground text-sm"
          id={`${finalId}-description`}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

function Select({
  name,
  label,
  options,
  error,
  helperText,
  className,
  ...props
}: {
  name: string;
  label?: string;
  options: Array<{ value: string; label: string }>;
  error?: string;
  helperText?: string;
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
      {label && (
        <Label
          className="font-medium text-foreground text-sm"
          htmlFor={finalId}
        >
          {label}
        </Label>
      )}
      <select
        aria-describedby={
          displayError || helperText
            ? `${finalId}-${displayError ? "error" : "description"}`
            : undefined
        }
        aria-invalid={displayError ? "true" : "false"}
        className={cn(
          "w-full rounded-lg border border-input px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring",
          displayError &&
            "border-danger focus-visible:border-danger focus-visible:ring-danger/50",
          className
        )}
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
      </select>
      {displayError && (
        <p className="text-danger text-sm" id={`${finalId}-error`} role="alert">
          {displayError}
        </p>
      )}
      {helperText && !displayError && (
        <p
          className="text-muted-foreground text-sm"
          id={`${finalId}-description`}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

function Checkbox({
  name,
  label,
  error,
  helperText,
  className,
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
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
        <input
          aria-describedby={
            displayError || helperText
              ? `${finalId}-${displayError ? "error" : "description"}`
              : undefined
          }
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
        {label && (
          <Label
            className="font-medium text-foreground text-sm"
            htmlFor={finalId}
          >
            {label}
          </Label>
        )}
      </div>
      {displayError && (
        <p className="text-danger text-sm" id={`${finalId}-error`} role="alert">
          {displayError}
        </p>
      )}
      {helperText && !displayError && (
        <p
          className="text-muted-foreground text-sm"
          id={`${finalId}-description`}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

// Pre-bound field components
function ImagesUpload({
  name,
  label,
  error,
  helperText,
  className,
  maxFiles = 5,
  accept = "image/*",
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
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
      {label && (
        <Label
          className="font-medium text-foreground text-sm"
          htmlFor={finalId}
        >
          {label}
        </Label>
      )}
      <input
        accept={accept}
        aria-describedby={
          displayError || helperText
            ? `${finalId}-${displayError ? "error" : "description"}`
            : undefined
        }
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
      {displayError && (
        <p className="text-danger text-sm" id={`${finalId}-error`} role="alert">
          {displayError}
        </p>
      )}
      {helperText && !displayError && (
        <p
          className="text-muted-foreground text-sm"
          id={`${finalId}-description`}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

function TagsInput({
  name,
  label,
  error,
  helperText,
  className,
  placeholder,
  onAddTag,
  onRemoveTag,
  ...props
}: {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
  className?: string;
  placeholder?: string;
  onAddTag?: (tag: string) => void;
  onRemoveTag?: (tag: string) => void;
} & Omit<ComponentProps<"input">, "name" | "type">) {
  const field = useFieldContext<string[]>();
  const inputId = useId();
  const finalId = props.id || inputId;
  const fieldError = field.state.meta.isTouched
    ? field.state.meta.errors?.[0]
    : undefined;
  const displayError = error || fieldError;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const value = e.currentTarget.value.trim();
      if (value && !field.state.value?.includes(value)) {
        const newTags = [...(field.state.value ?? []), value];
        field.handleChange(newTags);
        onAddTag?.(value);
        e.currentTarget.value = "";
      }
    }
  };

  const { t } = useTranslation();
  const handleRemoveTag = (tagToRemove: string) => {
    const newTags =
      field.state.value?.filter((tag) => tag !== tagToRemove) ?? [];
    field.handleChange(newTags);
    onRemoveTag?.(tagToRemove);
  };

  return (
    <div className="space-y-2">
      {label && (
        <Label
          className="font-medium text-foreground text-sm"
          htmlFor={finalId}
        >
          {label}
        </Label>
      )}
      <input
        aria-describedby={
          displayError || helperText
            ? `${finalId}-${displayError ? "error" : "description"}`
            : undefined
        }
        aria-invalid={displayError ? "true" : "false"}
        className={cn(
          "w-full rounded-md border border-primary-line px-3 py-2 shadow-sm hover:border-primary focus:outline-none focus:ring-2 focus:ring-ring",
          displayError &&
            "border-danger focus-visible:border-danger focus-visible:ring-danger/50",
          className
        )}
        id={finalId}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        type="text"
        {...props}
      />
      {field.state.value && field.state.value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {field.state.value.map((tag) => (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-1 text-primary text-xs"
              key={tag}
            >
              {tag}
              <button
                aria-label={`${t("common.remove", "Remove")}: ${tag}`}
                className="-my-1 -mr-1 inline-flex size-8 items-center justify-center rounded-full text-base text-primary hover:bg-primary-line"
                onClick={() => handleRemoveTag(tag)}
                type="button"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      {displayError && (
        <p className="text-danger text-sm" id={`${finalId}-error`} role="alert">
          {displayError}
        </p>
      )}
      {helperText && !displayError && (
        <p
          className="text-muted-foreground text-sm"
          id={`${finalId}-description`}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

// Pre-bound form components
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
    Checkbox,
    ImagesUpload,
    TagsInput,
  },
  formComponents: {
    Button,
    SubmitButton,
    CancelButton,
  },
});

// Export types for convenience
export type AppForm = ReturnType<typeof useAppForm>;
