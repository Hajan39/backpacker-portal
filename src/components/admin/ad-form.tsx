import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdCard } from "@/components/ads/ad-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  AD_LIMITS,
  AD_URL,
  type Ad,
  type AdDraft,
  type AdKind,
  type AdText,
  type AdTexts,
  filledAdTexts,
  saveAd,
} from "@/services/ads/ads-service";
import { countryOptions } from "@/utils/country-names";
import { languageName, languageOptions } from "@/utils/story-versions";
import { problemOf } from "./admin-texts";
import { Field } from "./field";

export const KINDS: Record<AdKind, string> = {
  commission: "Provize z nákupu",
  paid: "Zaplacené místo",
  own: "Naše vlastní věc",
};
export const PLACES: Record<Ad["place"], string> = {
  everywhere: "Všude",
  guides: "Průvodci",
  jobs: "Nabídky práce",
  market: "Tržiště a půjčovna",
};
/** What an advert at each place can be limited to. */
export const CATEGORIES: Record<Ad["place"], Record<string, string>> = {
  everywhere: {},
  guides: {
    working_holiday: "Working holiday v jednotlivých zemích",
    work: "Hledání práce a podvody",
    driving: "Auta a road trip",
  },
  jobs: {
    hospitality: "Pohostinství",
    agriculture: "Zemědělství",
    tourism: "Turistika",
    retail: "Maloobchod",
    construction: "Stavebnictví",
    healthcare: "Zdravotnictví",
    education: "Vzdělávání",
    remote: "Práce na dálku",
    other: "Jiné",
  },
  market: {
    vehicle: "Vozidla",
    camping_gear: "Kempingové vybavení",
    electronics: "Elektronika",
    clothing: "Oblečení",
    tools: "Nástroje",
    sports: "Sport",
    books: "Knihy",
    other: "Ostatní",
  },
};
const PARTS: [keyof AdText, string][] = [
  ["title", "Nadpis"],
  ["text", "Text"],
  ["button", "Tlačítko"],
];
const EMPTY: AdText = { title: "", text: "", button: "" };
const NEW: AdDraft = {
  advertiser: "",
  kind: "commission",
  place: "everywhere",
  category: null,
  country: null,
  url: "",
  texts: {},
  starts_on: "",
  ends_on: null,
};
const today = () => new Date().toISOString().slice(0, 10);

/** What is wrong, before the database refuses it without words. */
function problemIn(draft: AdDraft, texts: AdTexts | null): string {
  if (!texts) {
    return "Doplňte nadpis, text i tlačítko aspoň v jednom jazyce.";
  }
  if (!AD_URL.test(draft.url.trim())) {
    return "Odkaz musí začínat https:// a nesmí v něm být mezera ani heslo.";
  }
  return draft.ends_on && draft.ends_on < draft.starts_on
    ? "Konec je dřív než začátek."
    : "";
}

type AdFormProps = { ad?: Ad; onDone: () => void; onCancel: () => void };

export function AdForm({ ad, onDone, onCancel }: AdFormProps) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<AdDraft>(
    () => ad ?? { ...NEW, starts_on: today() }
  );
  const [texts, setTexts] = useState<AdTexts>({
    cs: EMPTY,
    en: EMPTY,
    ...ad?.texts,
  });
  const [problem, setProblem] = useState("");
  const save = useMutation({
    mutationFn: (filled: AdTexts) => saveAd({ ...draft, texts: filled }, ad),
    onSuccess: () => {
      for (const key of ["admin-ads", "ads"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      onDone();
    },
  });
  const change = (part: Partial<AdDraft>) =>
    setDraft((all) => ({ ...all, ...part }));
  const write = (code: string, part: Partial<AdText>) =>
    setTexts((all) => ({ ...all, [code]: { ...all[code], ...part } }));
  const submit = () => {
    const filled = filledAdTexts(texts);
    const wrong = problemIn(draft, filled);
    setProblem(wrong);
    if (filled && !wrong) {
      save.mutate(filled);
    }
  };
  const message = problem || (save.isError ? problemOf(save.error) : "");
  const categories = Object.entries(CATEGORIES[draft.place]);
  const shown = Object.entries(texts).find(([, text]) => text.title);
  return (
    <form
      className="space-y-4 rounded-lg bg-muted p-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          help="Jméno firmy. Návštěvník ho uvidí u reklamy."
          label="Čí je to reklama"
        >
          {(id) => (
            <Input
              id={id}
              maxLength={80}
              onChange={(event) => change({ advertiser: event.target.value })}
              required
              value={draft.advertiser}
            />
          )}
        </Field>
        <Field
          help="Návštěvník podle toho uvidí, proč tu reklama je."
          label="Co za ni máme"
        >
          {(id) => (
            <NativeSelect
              id={id}
              onChange={(event) =>
                change({ kind: event.target.value as AdKind })
              }
              value={draft.kind}
            >
              {Object.entries(KINDS).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field help="Část webu, kde se reklama objeví." label="Kde se ukáže">
          {(id) => (
            <NativeSelect
              id={id}
              onChange={(event) =>
                change({
                  place: event.target.value as Ad["place"],
                  category: null,
                })
              }
              value={draft.place}
            >
              {Object.entries(PLACES).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        {categories.length > 0 && (
          <Field help="Ukáže se jen u této kategorie." label="Jen v kategorii">
            {(id) => (
              <NativeSelect
                id={id}
                onChange={(event) =>
                  change({ category: event.target.value || null })
                }
                value={draft.category ?? ""}
              >
                <option value="">Všechny kategorie</option>
                {categories.map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        )}
        <Field help="Ukáže se jen u obsahu z této země." label="Jen u země">
          {(id) => (
            <NativeSelect
              id={id}
              onChange={(event) =>
                change({ country: event.target.value || null })
              }
              value={draft.country ?? ""}
            >
              <option value="">Všechny země</option>
              {countryOptions("cs").map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field help="Od tohoto dne se ukazuje." label="První den">
          {(id) => (
            <Input
              id={id}
              onChange={(event) => change({ starts_on: event.target.value })}
              required
              type="date"
              value={draft.starts_on}
            />
          )}
        </Field>
        <Field help="Prázdné znamená bez konce." label="Poslední den">
          {(id) => (
            <Input
              id={id}
              onChange={(event) =>
                change({ ends_on: event.target.value || null })
              }
              type="date"
              value={draft.ends_on ?? ""}
            />
          )}
        </Field>
        <Field
          className="sm:col-span-2"
          help="Celá adresa i s kódem partnera, začíná https://."
          label="Odkaz od partnera"
        >
          {(id) => (
            <Input
              id={id}
              inputMode="url"
              maxLength={1000}
              onChange={(event) => change({ url: event.target.value })}
              placeholder="https://"
              required
              value={draft.url}
            />
          )}
        </Field>
      </div>
      {Object.entries(texts).map(([code, text]) => (
        <fieldset className="space-y-3" key={code}>
          <legend className="mb-2 font-semibold first-letter:uppercase">
            {languageName(code, "cs")}
          </legend>
          {PARTS.map(([part, label]) => (
            <Field key={part} label={label}>
              {(id) => {
                const Box = part === "text" ? Textarea : Input;
                return (
                  <Box
                    id={id}
                    lang={code}
                    maxLength={AD_LIMITS[part]}
                    onChange={(event) =>
                      write(code, { [part]: event.target.value })
                    }
                    value={text[part]}
                  />
                );
              }}
            </Field>
          ))}
        </fieldset>
      ))}
      <NativeSelect
        aria-label="Přidat jazyk"
        className="sm:w-56"
        onChange={(event) => write(event.target.value, EMPTY)}
        value=""
      >
        <option value="">Přidat jazyk</option>
        {languageOptions("cs")
          .filter(({ code }) => !texts[code])
          .map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
      </NativeSelect>
      {shown && (
        <div className="space-y-2">
          <p className="font-semibold">Náhled</p>
          <AdCard ad={draft} language={shown[0]} text={shown[1]} />
        </div>
      )}
      {message && (
        <p className="text-danger text-sm" role="alert">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button loading={save.isPending} type="submit">
          {ad ? "Uložit změny" : "Uložit bez zveřejnění"}
        </Button>
        <Button onClick={onCancel} type="button" variant="outline">
          Zrušit
        </Button>
      </div>
    </form>
  );
}
