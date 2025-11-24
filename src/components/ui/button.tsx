import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        primary:
          "bg-primary-600 text-white shadow-md hover:bg-primary-700 hover:shadow-lg",
        secondary:
          "bg-secondary-600 text-white shadow-md hover:bg-secondary-700 hover:shadow-lg",
        amber:
          "bg-amber-600 text-white shadow-md hover:bg-amber-700 hover:shadow-lg",
        success:
          "bg-success-600 text-white shadow-md hover:bg-success-700 hover:shadow-lg",
        error:
          "bg-error-600 text-white shadow-md hover:bg-error-700 hover:shadow-lg",
        warning:
          "bg-warning-600 text-white shadow-md hover:bg-warning-700 hover:shadow-lg",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        transparent:
          "border border-white/30 bg-transparent text-white backdrop-blur-sm hover:border-white/50 hover:bg-white/10",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 min-h-[44px] touch-manipulation px-4 py-2", // Touch-friendly: 44px min height
        sm: "h-10 min-h-[40px] touch-manipulation rounded-md px-3", // Touch-friendly: 40px min height
        lg: "h-12 min-h-[48px] touch-manipulation rounded-md px-8", // Touch-friendly: 48px min height
        icon: "h-11 min-h-[44px] w-11 min-w-[44px] touch-manipulation", // Touch-friendly: 44px min size
        "mobile-lg":
          "h-14 min-h-[56px] touch-manipulation px-6 py-3 font-semibold text-base", // Extra large for mobile
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  loadingText?: string;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      loadingText,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const { t } = useTranslation();
    const Comp = asChild ? Slot : "button";
    const isDisabled = disabled || loading;

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={isDisabled}
        ref={ref}
        {...props}
      >
        {loading ? (
          <>
            <svg
              className="mr-2 h-4 w-4 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <title>{t("ui.loadingSpinner", "Loading spinner")}</title>
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                fill="currentColor"
              />
            </svg>
            {loadingText || t("common.loading")}
          </>
        ) : (
          children
        )}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
