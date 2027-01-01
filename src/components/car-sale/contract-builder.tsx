import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { printPage } from "@/utils/print-page";
import {
  type Contract,
  type ContractField,
  EMPTY_CONTRACT,
  type Prefill,
} from "./contract";
import { ContractSheet } from "./contract-sheet";

// Only the copy attached to <body> is printed, without the rest of the site.
const PRINT_CSS = `
.car-sale-print { display: none; }
@media print {
  @page { size: A4; margin: 14mm; }
  body { background: #fff !important; }
  body > :not(.car-sale-print) { display: none !important; }
  .car-sale-print { display: block; }
}`;

type FieldOptions = {
  type?: "date" | "time";
  inputMode?: "numeric" | "decimal";
  maxLength?: number;
};

const GROUPS: {
  title: string;
  fields: [ContractField, string, FieldOptions?][];
}[] = [
  ...(["seller", "buyer"] as const).map((party) => ({
    title: party,
    fields: [
      [`${party}Name`, "name"],
      [`${party}Address`, "address", { maxLength: 120 }],
      [`${party}Contact`, "contact"],
    ] as [ContractField, string, FieldOptions?][],
  })),
  {
    title: "vehicle",
    fields: [
      ["make", "make"],
      ["model", "model"],
      ["year", "year", { inputMode: "numeric" }],
      ["registration", "registration"],
      ["vin", "vin"],
      ["odometer", "odometer", { inputMode: "numeric" }],
    ],
  },
  {
    title: "sale",
    fields: [
      ["price", "price", { inputMode: "decimal" }],
      ["currency", "currency", { maxLength: 3 }],
      ["date", "date", { type: "date" }],
      ["time", "time", { type: "time" }],
    ],
  },
];

/** Two of these fit next to each other on a phone. */
const SHORT = new Set<ContractField>([
  "make",
  "model",
  "year",
  "registration",
  "price",
  "currency",
]);

export const ContractBuilder: React.FC<{ prefill: Prefill }> = ({
  prefill,
}) => {
  const { t, i18n } = useTranslation("carsale");
  const [contract, setContract] = useState<Contract>({
    ...EMPTY_CONTRACT,
    ...prefill,
  });
  const [addEnglish, setAddEnglish] = useState(true);
  const isEnglish = i18n.resolvedLanguage === "en";
  const bilingual = addEnglish && !isEnglish;

  const set = (field: ContractField, value: string) =>
    setContract((current) => ({ ...current, [field]: value }));

  return (
    <div className="space-y-4">
      <p className="text-foreground text-sm">{t("form.privacy")}</p>
      <Card>
        <CardContent>
          <form
            autoComplete="off"
            className="space-y-6"
            onSubmit={(event) => {
              event.preventDefault();
              void printPage();
            }}
          >
            {GROUPS.map((group) => (
              <fieldset key={group.title}>
                <legend className="mb-2 font-semibold text-lg">
                  {t(`form.${group.title}`)}
                </legend>
                <div className="grid grid-cols-2 items-end gap-3">
                  {group.fields.map(([field, name, options]) => (
                    <div
                      className={cn(
                        "min-w-0 space-y-1",
                        !SHORT.has(field) && "col-span-2 sm:col-span-1"
                      )}
                      key={field}
                    >
                      <Label
                        help={`contract.${name}`}
                        htmlFor={`car-sale-${field}`}
                      >
                        {t(`form.${name}`)}
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          className="h-11"
                          id={`car-sale-${field}`}
                          maxLength={80}
                          onChange={(e) => set(field, e.target.value)}
                          value={contract[field]}
                          {...options}
                        />
                        {field === "odometer" && (
                          <NativeSelect
                            aria-label={t("form.unit")}
                            className="w-auto shrink-0"
                            onChange={(e) => set("unit", e.target.value)}
                            value={contract.unit}
                          >
                            <option value="km">km</option>
                            <option value="mi">mi</option>
                          </NativeSelect>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </fieldset>
            ))}
            {(["defects", "included"] as const).map((field) => (
              <div className="space-y-1" key={field}>
                <Label help={`contract.${field}`} htmlFor={`car-sale-${field}`}>
                  {t(`form.${field}`)}
                </Label>
                <Textarea
                  id={`car-sale-${field}`}
                  maxLength={600}
                  onChange={(e) => set(field, e.target.value)}
                  rows={4}
                  value={contract[field]}
                />
              </div>
            ))}
            {!isEnglish && (
              <label className="flex min-h-11 items-center gap-3">
                <input
                  checked={addEnglish}
                  className="size-5"
                  onChange={(e) => setAddEnglish(e.target.checked)}
                  type="checkbox"
                />
                {t("form.bilingual")}
              </label>
            )}
            <Button className="min-h-11 w-full sm:w-auto" type="submit">
              {t("form.print")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <h3 className="font-semibold text-lg">{t("form.preview")}</h3>
      <div
        className="rounded-lg border border-border bg-card p-4 shadow-sm"
        data-testid="car-sale-preview"
      >
        <ContractSheet bilingual={bilingual} contract={contract} />
      </div>
      {createPortal(
        <div className="car-sale-print">
          <style>{PRINT_CSS}</style>
          <ContractSheet bilingual={bilingual} contract={contract} />
        </div>,
        document.body
      )}
    </div>
  );
};
