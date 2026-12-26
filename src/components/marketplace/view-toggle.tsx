import { LayoutGrid, LayoutList, MapIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";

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
    <Segmented className={className}>
      <SegmentedItem
        aria-pressed={viewMode === "list"}
        onClick={() => onViewModeChange("list")}
        title={t("marketplace.viewToggle.listView")}
      >
        <LayoutList className="h-4 w-4" />
        <span className="hidden sm:inline">
          {t("marketplace.viewToggle.list")}
        </span>
      </SegmentedItem>
      <SegmentedItem
        aria-pressed={viewMode === "map"}
        onClick={() => onViewModeChange("map")}
        title={t("marketplace.viewToggle.mapView")}
      >
        <MapIcon className="h-4 w-4" />
        <span className="hidden sm:inline">
          {t("marketplace.viewToggle.map")}
        </span>
      </SegmentedItem>
      <SegmentedItem
        aria-pressed={viewMode === "combined"}
        // Cards beside a map need a wide screen.
        className="hidden sm:flex"
        onClick={() => onViewModeChange("combined")}
        title={t("marketplace.viewToggle.combinedView")}
      >
        <LayoutGrid className="h-4 w-4" />
        <span className="hidden sm:inline">
          {t("marketplace.viewToggle.combined")}
        </span>
      </SegmentedItem>
    </Segmented>
  );
}
