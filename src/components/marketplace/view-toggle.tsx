import { LayoutGrid, LayoutList, MapIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ViewMode = "list" | "map" | "combined";

type ViewToggleProps = {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  className?: string;
};

export function ViewToggle({
  viewMode,
  onViewModeChange,
  className,
}: ViewToggleProps) {
  const { t } = useTranslation();
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-background p-1",
        className
      )}
    >
      <Button
        className="flex items-center gap-2"
        onClick={() => onViewModeChange("list")}
        size="sm"
        title={t("marketplace.viewToggle.listView")}
        variant={viewMode === "list" ? "default" : "ghost"}
      >
        <LayoutList className="h-4 w-4" />
        <span className="hidden sm:inline">
          {t("marketplace.viewToggle.list")}
        </span>
      </Button>
      <Button
        className="flex items-center gap-2"
        onClick={() => onViewModeChange("map")}
        size="sm"
        title={t("marketplace.viewToggle.mapView")}
        variant={viewMode === "map" ? "default" : "ghost"}
      >
        <MapIcon className="h-4 w-4" />
        <span className="hidden sm:inline">
          {t("marketplace.viewToggle.map")}
        </span>
      </Button>
      <Button
        // Cards beside a map need a wide screen.
        className="hidden items-center gap-2 sm:flex"
        onClick={() => onViewModeChange("combined")}
        size="sm"
        title={t("marketplace.viewToggle.combinedView")}
        variant={viewMode === "combined" ? "default" : "ghost"}
      >
        <LayoutGrid className="h-4 w-4" />
        <span className="hidden sm:inline">
          {t("marketplace.viewToggle.combined")}
        </span>
      </Button>
    </div>
  );
}
