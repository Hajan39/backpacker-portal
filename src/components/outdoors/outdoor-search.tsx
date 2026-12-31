import { useMutation } from "@tanstack/react-query";
import { LocateFixed, Search } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { geocodeLocation } from "@/services/geocoding/geocoding-service";
import type { Point } from "@/services/outdoors/outdoor-places";

const WAIT_MS = 10_000;
const KEPT_MS = 300_000;

const whereAmI = () =>
  new Promise<Point>((found, refused) => {
    if (!("geolocation" in navigator)) {
      refused(new Error("No geolocation"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => found({ lat: coords.latitude, lng: coords.longitude }),
      refused,
      { enableHighAccuracy: true, timeout: WAIT_MS, maximumAge: KEPT_MS }
    );
  });

/** Moves the map: to a town, or to where the visitor stands. */
export function OutdoorSearch({
  onTown,
  onMe,
}: {
  onTown: (point: Point) => void;
  onMe: (point: Point) => void;
}) {
  const { t } = useTranslation("outdoors");
  const [name, setName] = useState("");
  const town = useMutation({
    mutationFn: async (wanted: string) => {
      const point = await geocodeLocation(wanted);
      if (!point) {
        throw new Error("Not found");
      }
      return point;
    },
    onSuccess: onTown,
  });
  const me = useMutation({ mutationFn: whereAmI, onSuccess: onMe });
  const find = (event: FormEvent) => {
    event.preventDefault();
    const wanted = name.trim();
    if (wanted && !town.isPending) {
      me.reset();
      town.mutate(wanted);
    }
  };
  const problem =
    (town.isError && t("notFound")) ||
    (me.isError && t("translation:jobs.map.geoDenied"));
  return (
    <form className="mb-3 space-y-1" onSubmit={find}>
      <Label htmlFor="outdoor-town">{t("place")}</Label>
      <div className="flex gap-2 sm:max-w-xl">
        <Input
          aria-describedby={problem ? "outdoor-problem" : undefined}
          autoComplete="off"
          enterKeyHint="search"
          id="outdoor-town"
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
        <Button
          aria-label={t("search")}
          loading={town.isPending}
          size="icon"
          type="submit"
          variant="outline"
        >
          <Search aria-hidden="true" className="size-5" />
        </Button>
        <Button
          className="shrink-0 max-sm:w-11 max-sm:px-0"
          loading={me.isPending}
          onClick={() => {
            town.reset();
            me.mutate();
          }}
          type="button"
        >
          <LocateFixed
            aria-hidden="true"
            className="size-5 sm:mr-2 sm:size-4"
          />
          <span className="max-sm:sr-only">{t("near")}</span>
        </Button>
      </div>
      <p className="text-danger text-sm" id="outdoor-problem" role="status">
        {problem}
      </p>
    </form>
  );
}
