import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        primary: "bg-primary text-white hover:bg-primary-hover",
        secondary: "bg-accent text-white hover:bg-accent-hover",
        amber: "bg-accent text-white hover:bg-accent-hover",
        success: "bg-success text-white hover:bg-success-hover",
        error: "bg-danger text-white hover:bg-danger-hover",
        warning: "bg-warning text-white hover:bg-warning-hover",
        destructive:
          "border border-danger-line bg-card text-danger hover:bg-danger-soft",
        outline:
          "border border-border bg-card text-foreground shadow-xs hover:bg-muted",
        transparent:
          "border border-white/30 bg-transparent text-white backdrop-blur-sm hover:border-white/50 hover:bg-white/10",
        ghost: "hover:bg-muted hover:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 min-h-[44px] touch-manipulation px-4 py-2", // Touch-friendly: 44px min height
        sm: "h-10 min-h-[40px] touch-manipulation px-3", // Touch-friendly: 40px min height
        lg: "h-12 min-h-[48px] touch-manipulation px-8", // Touch-friendly: 48px min height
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
  ref?: React.Ref<HTMLButtonElement>;
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  loadingText,
  disabled,
  children,
  ref,
  ...props
}: ButtonProps): React.ReactElement {
  const { t } = useTranslation();
  const Comp = asChild ? Slot : "button";
  const isDisabled = disabled || loading;

  return (
    <Comp
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={isDisabled}
      ref={ref}
      {...props}
    >
      {loading ? (
        <>
          {/* Still there, so that the button keeps its width. */}
          <span
            aria-hidden="true"
            className="invisible inline-flex items-center gap-[inherit]"
          >
            {children}
          </span>
          <LoaderCircle
            aria-hidden="true"
            className="absolute size-5 animate-spin"
          />
          <span className="sr-only">{loadingText || t("common.loading")}</span>
        </>
      ) : (
        children
      )}
    </Comp>
  );
}

Button.displayName = "Button";

export { Button, buttonVariants };
