import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, Home } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";

export type BreadcrumbItem = {
  name: string;
  url: string;
  isCurrentPage?: boolean;
};

export type BreadcrumbsProps = {
  items: BreadcrumbItem[];
  showHome?: boolean;
  className?: string;
};

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  items,
  showHome = true,
  className = "",
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const allItems = showHome
    ? [
        {
          name: t("ui.navigation.home", "Home"),
          url: "/",
          isCurrentPage: false,
        },
        ...items,
      ]
    : items;

  return (
    <div
      className={`absolute top-16 left-0 z-50 hidden bg-white/80 px-4 py-2 backdrop-blur-sm sm:block ${className}`}
    >
      <nav
        aria-label={t("ui.navigation.breadcrumb", "Breadcrumb")}
        className="flex items-center space-x-2 text-sm"
      >
        <ol className="flex items-center space-x-2">
          {allItems.map((item, index) => (
            <li className="flex items-center" key={`${item.url}-${index}`}>
              {index > 0 && (
                <ChevronRight
                  aria-hidden="true"
                  className="mx-2 h-4 w-4 shrink-0 text-gray-400"
                />
              )}

              {item.isCurrentPage ? (
                <span aria-current="page" className="font-medium text-gray-900">
                  {index === 0 && showHome ? (
                    <Home aria-hidden="true" className="mr-1 inline h-4 w-4" />
                  ) : null}
                  {item.name}
                </span>
              ) : (
                <button
                  className="flex items-center text-gray-600 transition-colors hover:text-gray-900 hover:underline"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate({ to: item.url as string });
                  }}
                  type="button"
                >
                  {index === 0 && showHome ? (
                    <Home
                      aria-hidden="true"
                      className="mr-1 h-4 w-4 shrink-0"
                    />
                  ) : null}
                  <span>{item.name}</span>
                </button>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
};

// Predefined breadcrumbs for common pages
export const getJobsBreadcrumbs = (jobTitle?: string): BreadcrumbItem[] => {
  const items: BreadcrumbItem[] = [{ name: "Jobs", url: "/marketplace/jobs" }];

  if (jobTitle) {
    items.push({ name: jobTitle, url: "#", isCurrentPage: true });
  }

  return items;
};

export const getVehiclesBreadcrumbs = (
  vehicleTitle?: string
): BreadcrumbItem[] => {
  const items: BreadcrumbItem[] = [
    { name: "Vehicles", url: "/marketplace/vehicles" },
  ];

  if (vehicleTitle) {
    items.push({ name: vehicleTitle, url: "#", isCurrentPage: true });
  }

  return items;
};

export const getCreateJobBreadcrumbs = (): BreadcrumbItem[] => [
  { name: "Jobs", url: "/marketplace/jobs" },
  { name: "Create Job", url: "/me/jobs/create", isCurrentPage: true },
];

export const getCreateVehicleBreadcrumbs = (): BreadcrumbItem[] => [
  { name: "Vehicles", url: "/marketplace/vehicles" },
  {
    name: "Create Vehicle",
    url: "/marketplace/vehicles/create",
    isCurrentPage: true,
  },
];

export const getProfileBreadcrumbs = (): BreadcrumbItem[] => [
  { name: "Profile", url: "/me/profile", isCurrentPage: true },
];

export const getSettingsBreadcrumbs = (): BreadcrumbItem[] => [
  { name: "Settings", url: "/me/settings", isCurrentPage: true },
];

export const getCommunityBreadcrumbs = (): BreadcrumbItem[] => [
  { name: "Community", url: "/community", isCurrentPage: true },
];

export const getTravelBreadcrumbs = (): BreadcrumbItem[] => [
  { name: "Travel", url: "/travel", isCurrentPage: true },
];

export const getMessagesBreadcrumbs = (): BreadcrumbItem[] => [
  { name: "Messages", url: "/me/messages", isCurrentPage: true },
];

// Dynamic breadcrumbs based on current route
export const getBreadcrumbsFromPath = (pathname: string): BreadcrumbItem[] => {
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs: BreadcrumbItem[] = [];

  let currentPath = "";

  segments.forEach((segment, index) => {
    currentPath += `/${segment}`;

    // Convert segment to readable name
    const name = segment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

    breadcrumbs.push({
      name,
      url: currentPath,
      isCurrentPage: index === segments.length - 1,
    });
  });

  return breadcrumbs;
};
