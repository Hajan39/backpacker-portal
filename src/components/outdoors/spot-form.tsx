import { useStore } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { LocateFixed } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { useAppForm } from "@/components/forms/form-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  type Point,
  type View,
  whereAmI,
} from "@/services/outdoors/outdoor-places";
import {
  checkSpot,
  EMPTY_SPOT,
  pointOf,
  SPOT_ACCESS,
  SPOT_KINDS,
  type SpotProblems,
  type SpotRow,
  type SpotValues,
  toSpotValues,
} from "@/services/outdoors/spot-form";
import { type Spot, saveSpot } from "@/services/outdoors/spots-service";
import { dbErrorKey } from "@/utils/db-error";
import { PhotoPosition } from "./photo-position";
import { SpotPicker } from "./spot-picker";

const ERRORS = ["spot_limit", "spot_daily"] as const;
const DECIMALS = 6;

export function SpotForm({
  spot,
  start,
  userId,
}: {
  spot?: Spot;
  /** What the picker shows before a point is chosen. */
  start: View;
  userId: string;
}) {
  const { t } = useTranslation(["outdoors", "stays"]);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [problems, setProblems] = useState<SpotProblems>({});
  const save = useMutation({
    mutationFn: (row: SpotRow) => saveSpot(row, userId, spot?.id),
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ["spots"] });
      await navigate({
        to: "/stays/outdoors/$spotId",
        params: { spotId: id },
      });
    },
  });
  const form = useAppForm({
    defaultValues: spot ? toSpotValues(spot) : EMPTY_SPOT,
    onSubmit: ({ value }) => {
      const checked = checkSpot(value);
      if ("row" in checked) {
        setProblems({});
        save.mutate(checked.row);
        return;
      }
      setProblems(checked.problems);
      // The mistakes are drawn first.
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus()
      );
    },
  });
  const lat = useStore(form.store, (state) => state.values.lat);
  const lng = useStore(form.store, (state) => state.values.lng);
  const mark = (point: Point) => {
    form.setFieldValue("lat", point.lat.toFixed(DECIMALS));
    form.setFieldValue("lng", point.lng.toFixed(DECIMALS));
  };
  const here = useMutation({ mutationFn: whereAmI, onSuccess: mark });
  const error = (name: keyof SpotValues) =>
    problems[name] && t(`spot.problems.${problems[name]}`);
  const options = (values: readonly string[], label: (key: string) => string) =>
    values.map((value) => ({ value, label: label(value) }));

  return (
    <form
      className="space-y-6"
      data-testid="spot-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      ref={formRef}
    >
      <Card className="gap-4 p-4 sm:p-6">
        <div>
          <h2 className="font-semibold text-foreground text-lg">
            {t("spot.point")}
          </h2>
          <p className="text-muted-foreground text-sm">{t("spot.pointHint")}</p>
        </div>
        <SpotPicker onPick={mark} point={pointOf(lat, lng)} start={start} />
        <div className="space-y-1">
          <Button
            loading={here.isPending}
            onClick={() => here.mutate()}
            type="button"
            variant="outline"
          >
            <LocateFixed aria-hidden="true" className="mr-2 size-4" />
            {t("spot.here")}
          </Button>
          <p className="text-danger text-sm" role="status">
            {here.isError && t("translation:jobs.map.geoDenied")}
          </p>
        </div>
        <PhotoPosition
          onName={(name) => {
            if (!form.getFieldValue("name").trim()) {
              form.setFieldValue("name", name);
            }
          }}
          onPoint={mark}
        />
        <div className="grid grid-cols-2 items-start gap-4">
          {(["lat", "lng"] as const).map((name) => (
            <form.AppField key={name} name={name}>
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  error={error(name)}
                  label={t(`spot.${name}`)}
                  name={name}
                  required
                />
              )}
            </form.AppField>
          ))}
        </div>
      </Card>
      <Card className="gap-4 p-4 sm:p-6">
        <form.AppField name="kind">
          {(field) => (
            <field.Select
              label={t("spot.kind")}
              name="kind"
              options={options(SPOT_KINDS, (key) => t(`kinds.${key}`))}
            />
          )}
        </form.AppField>
        <form.AppField name="name">
          {(field) => (
            <field.TextField
              error={error("name")}
              label={t("spot.name")}
              maxLength={80}
              name="name"
              required
            />
          )}
        </form.AppField>
        <form.AppField name="note">
          {(field) => (
            <field.Textarea
              error={error("note")}
              helperText={t("spot.noteHint")}
              label={t("spot.note")}
              maxLength={1000}
              name="note"
              required
              rows={4}
            />
          )}
        </form.AppField>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <form.AppField name="access">
            {(field) => (
              <field.Select
                label={t("spot.access")}
                name="access"
                options={options(SPOT_ACCESS, (key) =>
                  t(`spot.accessOptions.${key}`)
                )}
              />
            )}
          </form.AppField>
          <form.AppField name="price">
            {(field) => (
              <field.Select
                label={t("spot.price")}
                name="price"
                options={[
                  { value: "", label: t("spot.unknownPrice") },
                  { value: "free", label: t("facts.free") },
                  { value: "paid", label: t("facts.paid") },
                ]}
              />
            )}
          </form.AppField>
        </div>
      </Card>
      {save.isError && (
        <p className="text-danger text-sm" role="alert">
          {dbErrorKey(save.error, ERRORS) === "generic"
            ? t("stays:errors.generic")
            : t(`spot.errors.${dbErrorKey(save.error, ERRORS)}`)}
        </p>
      )}
      <Button loading={save.isPending} type="submit">
        {spot ? t("stays:save") : t("spot.publish")}
      </Button>
      <DataNote withTerms>{t("spot.dataNote")}</DataNote>
    </form>
  );
}
