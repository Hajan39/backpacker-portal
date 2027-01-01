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
  gone: "stránek mimo mapu webu",
};

/** The same as names of rows. */
export const PARTS: Record<string, string> = {
  static: "Stálé stránky a průvodci",
  landing: "Přehledy práce",
  jobs: "Nabídky práce",
  gone: "Už nejsou v mapě webu",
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
    why: "Google dlouhé titulky zkracuje. Samo o sobě to kliknutí ubírat nemusí.",
    todo: "Měňte jen stránky, které jsou i v nálezu Lidé stránky vidí, ale neotevřou.",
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
    todo: "Podívejte se ve Vyhledávání do skupin podle délky, jestli krátké stránky Google opravdu vynechává.",
  },
  job_without_markup: {
    title: "Nabídka bez značek pro Google vyhledávání práce",
    why: "Zdroj posílá jen začátek textu a neúplnou nabídku záměrně neoznačujeme.",
    todo: "Není co opravovat. Jestli tyto stránky někoho přivádějí, ukazuje Vyhledávání.",
  },
  not_in_google: {
    title: "Google stránky nemá",
    why: "Přečetl je a nezařadil, nebo je ještě nečetl. Ve výsledcích se neukážou.",
    todo: "Důvody jsou ve Vyhledávání. U vlastních stránek přidejte odkazy a obsah, u nabídek porovnejte skupiny a teprve pak rozhodněte o mapě webu.",
  },
  passed_by: {
    title: "Lidé stránky vidí, ale neotevřou",
    why: "Kliknutí je výrazně méně než u našich ostatních stránek na podobné pozici.",
    todo: "Přepište titulek a popis, aby odpovídal tomu, co lidé hledají. U nabídek práce upravte šablonu, ne jednotlivé texty.",
  },
  near_top: {
    title: "Stránky kousek od prvních míst",
    why: "Jsou na 4. až 20. místě a lidé je hledají. Posun nahoru tu přinese nejvíc.",
    todo: "Začněte první v seznamu: doplňte, co na ní chybí, a odkažte na ni z příbuzných stránek.",
  },
  fell: {
    title: "Stránky ztratily návštěvy",
    why: "Proti předchozím 28 dnům je pokles větší, než jaký dělá náhoda.",
    todo: "Podívejte se na změny na stránkách a na pozici. Může to být i sezona.",
  },
  site_fell: {
    title: "Návštěvy z Googlu klesly na celém webu",
    why: "Proti předchozím 28 dnům ubyla aspoň pětina kliknutí.",
    todo: "Zkontrolujte nálezy P0 a P1 a nedávné změny. Pokud nic nenajdete, porovnejte se stejným obdobím loni.",
  },
  leaves: {
    title: "Lidé přijdou a nic dalšího neudělají",
    why: "Registrací a odpovědí je výrazně méně než u našich ostatních stránek stejného druhu.",
    todo: "Otevřete stránku a zkontrolujte, jestli je na ní vidět, co může člověk udělat dál.",
  },
  sign_ups_fell: {
    title: "Ubylo registrací z vyhledávání",
    why: "Proti předchozím 28 dnům je pokles větší, než jaký dělá náhoda.",
    todo: "Zkuste se sami zaregistrovat. Pak porovnejte, jestli neklesly i návštěvy.",
  },
  slow: {
    title: "Stránky se návštěvníkům otevírají pomalu",
    why: "Nejméně čtvrtina skutečných návštěv čeká déle, než Google považuje za dobré.",
    todo: "Začněte první v seznamu. Nejčastěji pomůže menší první obrázek a méně kódu při otevření.",
  },
  slow_in_test: {
    title: "Stránky jsou pomalé v testu Googlu",
    why: "Test napodobuje slabší telefon. O skutečných návštěvnících nic neříká, těch má Google zatím málo.",
    todo: "Otevřete stránku v PageSpeed Insights a podívejte se, co ji zdržuje. Spěchat není kam.",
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
const GOOGLE_PROBLEMS: [RegExp, string][] = [
  [
    /^(github_identity|google_identity|google_account)/,
    "Google neuznal přístup úlohy. Zkontrolujte nastavení podle docs/seo.md.",
  ],
  [
    /^search_(401|403|site_missing)$/,
    "Účet úlohy nemá v Search Console přístup k našemu webu.",
  ],
  [/^index_(401|403)$/, "Účet úlohy se nesmí ptát na stav stránek."],
  [/_429$/, "Google na dnešek vyčerpal náš limit. Příště to zkusí znovu."],
  [
    /^analytics_(401|403|property_missing)$/,
    "Účet úlohy nemá přístup k našim datům v Google Analytics.",
  ],
  [
    /^analytics_property_unclear$/,
    "Účet úlohy vidí víc služeb Google Analytics. Má vidět jen naši.",
  ],
  [
    /^analytics_empty$/,
    "Google Analytics nemá žádné návštěvy. Měření na webu nejspíš nefunguje.",
  ],
  [
    /^speed_403$/,
    "V projektu Google není zapnutá služba PageSpeed Insights. Spusťte znovu nastavení podle docs/seo.md.",
  ],
  [/^speed_empty$/, "Google nedokázal otestovat většinu stránek."],
  [
    /^speed_no_pages$/,
    "Není co měřit, nejdřív musí proběhnout kontrola vlastních stránek.",
  ],
  [/^search_empty$/, "Search Console nevrátila žádná data."],
  [/_(timeout|5\d\d)$/, "Google neodpovídal."],
];
export const problemText = (code: string): string =>
  PROBLEMS[code] ??
  GOOGLE_PROBLEMS.find(([pattern]) => pattern.test(code))?.[1] ??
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

/** Groups of adverts from the function seo_job_groups. */
export const JOB_KINDS: Record<string, string> = {
  source: "Podle zdroje",
  age: "Podle stáří",
  words: "Podle délky textu",
  marks: "Podle značek pro Google vyhledávání práce",
};
export const JOB_GROUPS: Record<string, string> = {
  member: "Od členů",
  adzuna: "Adzuna",
  remoteok: "Remote OK",
  month: "Do 30 dnů",
  quarter: "30 až 90 dnů",
  older: "Starší než 90 dnů",
  few: "Méně než 100 slov",
  some: "100 až 299 slov",
  many: "300 slov a více",
  yes: "Má značky",
  no: "Nemá značky",
  unknown: "Mezitím skončily",
};

/** What a change brought, from the function seo_change_effects. */
export const CHANGE_STATES: Record<string, string> = {
  up: "Pomohla",
  down: "Uškodila",
  same: "Beze změny",
  little: "Málo dat",
  no_before: "Chybí data z doby před změnou",
};

/** Google answers in English. What is not here is shown as it came. */
export const INDEX_STATES: Record<string, string> = {
  "Crawled - currently not indexed": "Google ji přečetl, ale nezařadil",
  "Discovered - currently not indexed": "Google o ní ví, ale ještě ji nečetl",
  "URL is unknown to Google": "Google ji nezná",
  "Duplicate without user-selected canonical": "Google ji má za kopii jiné",
  "Duplicate, Google chose different canonical than user":
    "Google vybral jako hlavní jinou adresu",
  "Alternate page with proper canonical tag": "Odkazuje na hlavní adresu",
  "Page with redirect": "Přesměrování",
  "Not found (404)": "Nenalezena",
  "Soft 404": "Google ji má za prázdnou",
  "Excluded by 'noindex' tag": "Zakazuje ji značka noindex",
  "Blocked by robots.txt": "Zakazuje ji robots.txt",
  "Server error (5xx)": "Chyba serveru",
};

/** What will come later, so that a missing number is not taken for a zero. */
export const NOT_CONNECTED: Record<"search" | "conversion", string> = {
  search:
    "Kliknutí, zobrazení a pozice přijdou ze Search Console. Zatím není připojená.",
  conversion:
    "Kolik lidí z vyhledávání se zaregistruje, přijde z Google Analytics. Zatím nejsou připojené.",
};
