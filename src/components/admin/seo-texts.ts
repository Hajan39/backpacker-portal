/** The words for /admin/seo. Rules come from scripts/seo/page-rules.ts. */
export const AREAS = {
  technical: "Technika",
  search: "Vyhledávání",
  content: "Obsah",
  conversion: "Registrace",
} as const;
export type Area = keyof typeof AREAS;

type Look = {
  label: string;
  variant: "destructive" | "secondary" | "default" | "outline";
};
export const EFFECTS: Record<string, Look> = {
  blocks: { label: "Brání zobrazení v Google", variant: "destructive" },
  loses: { label: "Ubírá návštěvy", variant: "secondary" },
  gains: { label: "Příležitost", variant: "default" },
  unsure: { label: "Zatím bez dat", variant: "outline" },
};

export const SECTIONS: Record<string, string> = {
  static: "stálých stránek a průvodců",
  landing: "přehledů práce",
  jobs: "nabídek práce",
  site: "stránek webu",
};

type Advice = { title: string; why: string; todo: string };
export const RULES: Record<string, Advice> = {
  not_open: {
    title: "Stránka z mapy webu se neotevře",
    why: "Mapa webu ji Googlu nabízí, ale server vrací chybu nebo přesměrování.",
    todo: "Opravte stránku, nebo ji z mapy webu odeberte.",
  },
  noindex: {
    title: "Stránka z mapy webu zakazuje vyhledávače",
    why: "Má značku noindex, takže ji Google nezobrazí, i když ji v mapě webu nabízíme.",
    todo: "Rozhodněte, jestli do vyhledávání patří. Podle toho odeberte značku, nebo stránku z mapy.",
  },
  robots_closed: {
    title: "Soubor robots.txt zavírá stránky, které chceme ve vyhledávání",
    why: "Google je kvůli tomu nemůže přečíst.",
    todo: "Zkontrolujte poslední změnu robots.txt a zákaz odstraňte.",
  },
  canonical_elsewhere: {
    title: "Stránka se odkazuje na jinou adresu jako na hlavní",
    why: "Google pak ukazuje tu druhou.",
    todo: "Opravte značku canonical, aby vedla na vlastní adresu.",
  },
  canonical_missing: {
    title: "Chybí hlavní adresa stránky (canonical)",
    why: "Když se stejná stránka otevírá na více adresách, Google si vybere sám.",
    todo: "Doplňte značku canonical.",
  },
  structured_data_broken: {
    title: "Strukturovaná data nejdou přečíst",
    why: "Google z nich nemůže udělat bohatší výsledek.",
    todo: "Ověřte stránku v Rich Results Test a opravte zápis.",
  },
  title_missing: {
    title: "Chybí titulek",
    why: "Titulek je to první, co člověk ve výsledcích čte.",
    todo: "Doplňte titulek, který říká, co na stránce je.",
  },
  title_same: {
    title: "Více stránek má stejný titulek",
    why: "Ve výsledcích se nedají rozeznat a mohou si konkurovat.",
    todo: "Dejte každé stránce vlastní titulek.",
  },
  title_long: {
    title: "Dlouhý titulek",
    why: "Google dlouhé titulky zkracuje. Jestli to ubírá kliknutí, ukáže až Search Console.",
    todo: "Zatím neměňte. Vraťte se k tomu, až budou čísla o kliknutích.",
  },
  description_same: {
    title: "Více stránek má stejný popis",
    why: "Popis nepomáhá vybrat tu správnou.",
    todo: "Napište každé stránce vlastní popis.",
  },
  description_short: {
    title: "Krátký popis",
    why: "Google si pak nejspíš vybere kus textu sám.",
    todo: "Doplňte větu o tom, co návštěvník na stránce najde.",
  },
  few_words: {
    title: "Málo textu",
    why: "Stránka má méně než 100 slov. Google takové stránky někdy nezařadí.",
    todo: "Počkejte na data ze Search Console. Teprve pak rozhodněte, co s nimi.",
  },
  job_without_markup: {
    title: "Nabídka bez značek pro Google vyhledávání práce",
    why: "Zdroj posílá jen začátek textu a neúplnou nabídku záměrně neoznačujeme.",
    todo: "Není co opravovat. Search Console ukáže, jestli tyto stránky někoho přivádějí.",
  },
};
export const ruleTexts = (rule: string): Advice =>
  RULES[rule] ?? {
    title: rule,
    why: "Nový druh nálezu, ke kterému tu zatím chybí vysvětlení.",
    todo: "Podívejte se na příklady.",
  };

const PROBLEMS: Record<string, string> = {
  site_unreachable: "Web příliš často neodpovídal.",
  robots_unreachable: "Soubor robots.txt se neotevřel.",
  sitemap_static: "Mapa stálých stránek je prázdná nebo nejde otevřít.",
  sitemap_landing: "Mapa přehledů práce je prázdná nebo nejde otevřít.",
  sitemap_jobs: "Mapa nabídek je prázdná nebo nejde otevřít.",
  sitemap_foreign: "V mapě webu je cizí adresa.",
};
export const problemText = (code: string): string =>
  PROBLEMS[code] ??
  (code.startsWith("database_")
    ? "Výsledek se nepodařilo uložit do databáze."
    : "Kontrola skončila neočekávanou chybou.");

export const FIELDS: Record<string, string> = {
  title: "Titulek",
  description: "Popis",
  canonical: "Hlavní adresa",
  indexable: "Povolení pro vyhledávače",
  status: "Odpověď serveru",
};

/** What will come later, so that a missing number is not taken for a zero. */
export const NOT_CONNECTED: Record<"search" | "conversion", string> = {
  search:
    "Kliknutí, zobrazení a pozice přijdou ze Search Console. Zatím není připojená.",
  conversion:
    "Kolik lidí z vyhledávání se zaregistruje, přijde z Google Analytics. Zatím nejsou připojené.",
};
