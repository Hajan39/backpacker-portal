import { useTranslation } from "react-i18next";
import type { Contract, ContractField } from "./contract";

type Props = { contract: Contract; bilingual: boolean };

const PARTY = ["Name", "Address", "Contact"] as const;
const VEHICLE: ContractField[] = [
  "make",
  "model",
  "year",
  "vin",
  "registration",
  "odometer",
];
const SALE: ContractField[] = ["price", "date", "time"];

/** The page that gets printed. Empty fields stay as lines to fill in by hand. */
export const ContractSheet: React.FC<Props> = ({ contract, bilingual }) => {
  const { t, i18n } = useTranslation("carsale");
  const english = i18n.getFixedT("en", "carsale");
  const label = (key: string) => {
    const own = t(key);
    const other = english(key);
    return bilingual && own !== other ? `${own} / ${other}` : own;
  };
  const sentence = (key: string) => (
    <>
      <p>{t(key)}</p>
      {bilingual && t(key) !== english(key) && (
        <p className="italic" lang="en">
          {english(key)}
        </p>
      )}
    </>
  );

  const value = (field: ContractField) => {
    const text = contract[field].trim();
    if (!text) {
      return "";
    }
    if (field === "odometer") {
      return `${text} ${contract.unit}`;
    }
    return field === "price" ? `${text} ${contract.currency}`.trim() : text;
  };

  const row = (field: ContractField, name: string) => (
    <div className="flex items-end gap-2" key={field}>
      <dt className="max-w-[55%] shrink-0 text-foreground">{label(name)}:</dt>
      <dd
        className="flex min-h-6 min-w-0 flex-1 items-end break-all border-input border-b font-medium"
        data-field={field}
      >
        {value(field)}
        {/* The currency is still unknown when only the price is left empty. */}
        {field === "price" && !contract.price.trim() && contract.currency}
      </dd>
    </div>
  );

  const block = (field: "defects" | "included") => (
    <section>
      <h3 className="font-semibold">{label(`form.${field}`)}</h3>
      {contract[field].trim() ? (
        <p className="whitespace-pre-wrap break-words" data-field={field}>
          {contract[field]}
        </p>
      ) : (
        <div data-field={field}>
          <div className="h-6 border-input border-b" />
          <div className="h-6 border-input border-b" />
        </div>
      )}
    </section>
  );

  return (
    <article className="space-y-3 bg-card text-[13px] text-foreground leading-snug">
      <h2 className="font-semibold text-xl">{label("sheet.title")}</h2>
      <div className="border-2 border-foreground p-2 font-semibold">
        {sentence("sheet.notice")}
      </div>
      <div>{sentence("sheet.agreement")}</div>
      <div className="grid gap-3 sm:grid-cols-2 print:grid-cols-2">
        {(["seller", "buyer"] as const).map((party) => (
          <section key={party}>
            <h3 className="font-semibold">{label(`form.${party}`)}</h3>
            <dl className="space-y-1">
              {PARTY.map((part) =>
                row(`${party}${part}`, `form.${part.toLowerCase()}`)
              )}
            </dl>
          </section>
        ))}
      </div>
      <section>
        <h3 className="font-semibold">{label("form.vehicle")}</h3>
        <dl className="space-y-1">
          {VEHICLE.map((field) => row(field, `form.${field}`))}
        </dl>
      </section>
      <section>
        <h3 className="font-semibold">{label("form.sale")}</h3>
        <dl className="space-y-1">
          {SALE.map((field) => row(field, `form.${field}`))}
        </dl>
      </section>
      {block("defects")}
      {block("included")}
      <div className="grid break-inside-avoid grid-cols-2 gap-6 pt-2">
        {(["seller", "buyer"] as const).map((party) => (
          <section key={party}>
            <h3 className="font-semibold">{label(`form.${party}`)}</h3>
            <div className="h-10 border-input border-b" />
            <p>{label("sheet.signature")}</p>
            <div className="h-8 border-input border-b" />
            <p>{label("sheet.signedAt")}</p>
          </section>
        ))}
      </div>
    </article>
  );
};
