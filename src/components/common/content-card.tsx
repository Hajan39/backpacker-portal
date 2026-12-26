import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type ContentCardProps = {
  title?: string | ReactNode;
  icon?: LucideIcon;
  children: ReactNode;
  maxWidth?: "4xl" | "6xl" | "none";
  separateHeader?: boolean; // Whether to separate header from content with border
  className?: string; // Additional wrapper classes (e.g., "mb-16")
};

export const ContentCard: React.FC<ContentCardProps> = ({
  title,
  icon: Icon,
  children,
  maxWidth = "4xl",
  separateHeader = false,
  className = "",
}) => {
  const maxWidthClasses = {
    "4xl": "mx-auto max-w-4xl",
    "6xl": "mx-auto max-w-6xl",
    none: "",
  };

  const wrapperClass = `${maxWidthClasses[maxWidth]} ${className}`.trim();

  return (
    <div className={wrapperClass}>
      <div className="rounded-xl border border-border bg-card shadow-xs">
        {title && separateHeader && (
          <div className="border-border border-b p-4 sm:p-6">
            <h3 className="flex items-center gap-2 font-semibold text-foreground text-xl">
              {Icon && <Icon className="h-6 w-6 text-primary" />}
              {title}
            </h3>
          </div>
        )}
        <div className="p-4 sm:p-6">
          {title && !separateHeader && Icon && (
            <div className="mb-6 flex items-start gap-4">
              <Icon className="mt-1 h-8 w-8 text-primary" />
              <div className="flex-1">
                {typeof title === "string" ? (
                  <h2 className="mb-4 font-semibold text-foreground text-xl">
                    {title}
                  </h2>
                ) : (
                  title
                )}
                {children}
              </div>
            </div>
          )}
          {title && !separateHeader && !Icon && (
            <>
              {typeof title === "string" ? (
                <h2 className="mb-4 font-semibold text-foreground text-xl">
                  {title}
                </h2>
              ) : (
                title
              )}
              {children}
            </>
          )}
          {!title && children}
          {title && separateHeader && children}
        </div>
      </div>
    </div>
  );
};
