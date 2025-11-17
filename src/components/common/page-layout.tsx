import type { ReactNode } from "react";

type PageLayoutProps = {
  children: ReactNode;
  title?: string;
  description?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
  className?: string;
};

import type React from "react";

export const PageLayout: React.FC<PageLayoutProps> = ({
  children,
  title,
  description,
  maxWidth = "2xl",
  className = "",
}) => {
  const maxWidthClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-4xl",
    xl: "max-w-6xl",
    "2xl": "max-w-7xl",
    full: "max-w-none",
  };

  return (
    <div
      className={`min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50 py-8 ${className}`}
    >
      <div
        className={`mx-auto px-4 sm:px-6 lg:px-8 ${maxWidthClasses[maxWidth]}`}
      >
        {(title || description) && (
          <div className="mb-8">
            {title && (
              <h1 className="mb-4 font-bold text-3xl text-primary-800">
                {title}
              </h1>
            )}
            {description && (
              <p className="text-lg text-primary-700">{description}</p>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
