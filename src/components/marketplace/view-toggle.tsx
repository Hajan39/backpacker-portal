import { LayoutGrid, LayoutList, Map } from "lucide-react";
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
        title="List View"
        variant={viewMode === "list" ? "default" : "ghost"}
      >
        <LayoutList className="h-4 w-4" />
        <span className="hidden sm:inline">List</span>
      </Button>
      <Button
        className="flex items-center gap-2"
        onClick={() => onViewModeChange("map")}
        size="sm"
        title="Map View"
        variant={viewMode === "map" ? "default" : "ghost"}
      >
        <Map className="h-4 w-4" />
        <span className="hidden sm:inline">Map</span>
      </Button>
      <Button
        className="flex items-center gap-2"
        onClick={() => onViewModeChange("combined")}
        size="sm"
        title="Combined View"
        variant={viewMode === "combined" ? "default" : "ghost"}
      >
        <LayoutGrid className="h-4 w-4" />
        <span className="hidden sm:inline">Combined</span>
      </Button>
    </div>
  );
}
