import type { ContentState, ContentType } from "@/services/admin/admin-service";

/** Czech only: the administration is a tool for the operator of the site. */
export const CONTENT_NAMES: Record<ContentType, string> = {
  listing: "Inzeráty",
  job: "Práce od členů",
  imported_job: "Práce z jiných webů",
  ride: "Spolujízdy",
  story: "Příběhy",
  plan: "Veřejné plány cest",
  question: "Otázky",
  answer: "Odpovědi",
  question_comment: "Komentáře u otázek",
  member_review: "Hodnocení členů",
  employer_review: "Recenze zaměstnavatelů",
  experience: "Zkušenosti v profilech",
  feedback: "Zpětná vazba",
  feedback_comment: "Komentáře u zpětné vazby",
  stay: "Ubytování",
  spot: "Místa venku",
};

export const STATE_NAMES: Record<ContentState, string> = {
  all: "Vše",
  live: "Na webu",
  hidden: "Skryté",
  waiting: "Čeká na schválení",
  ended: "Ukončené",
};

export const REASONS = [
  "Podvod nebo pokus o podvod",
  "Nevyžádaná reklama nebo opakované příspěvky",
  "Urážky nebo vyhrožování",
  "Nepravdivé údaje nebo cizí fotografie",
  "Obsah v rozporu se zákonem",
  "Osobní údaje jiného člověka",
];

/** What the author can put right before sending it again. */
export const RETURN_REASONS = [
  "Text je moc krátký. Doplňte prosím víc podrobností.",
  "Text je hlavně reklama.",
  "Chybí zdroj u částek nebo pravidel, která uvádíte.",
  "Fotky vypadají jako cizí. Použijte prosím vlastní.",
  ...REASONS,
];

const PROBLEMS: Record<string, string> = {
  nothing_to_hide:
    "Věc už na webu není, takže není co skrýt. Vyřiďte nahlášení bez skrytí.",
  reason_needed: "Napište důvod, aspoň tři znaky.",
  handover_open:
    "Věc se právě předává. Počkejte na konec předání, nebo zablokujte účet.",
  ride_stays_cancelled:
    "Spolucestující už vědí, že je jízda zrušená. Vrátit se nedá.",
  owner_blocked: "Autor je zablokovaný. Obsah se vrátí s odblokováním účtu.",
  not_yourself: "Vlastní účet tady měnit nemůžete.",
  is_admin: "Správce nejde zablokovat. Nejdřív mu odeberte práva.",
  not_trusted:
    "Správcem se může stát jen člen s potvrzenou adresou a bez blokace.",
  files_left:
    "Fotky zmizely z webu, ale soubory se smazat nepovedlo. Smažou se s příštím mazáním fotek.",
  faq_texts: "Zkontrolujte délku otázky a odpovědi.",
  faq_language: "Ke zveřejnění je potřeba čeština nebo angličtina.",
  faq_full: "Víc než sto dotazů přidat nejde. Nejdřív nějaký smažte.",
  job_missing: "Taková nabídka neexistuje.",
  job_imported:
    "Tahle nabídka je převzatá z jiného webu. Zvýraznit jde jen práci vloženou členem.",
  job_not_listed: "Nabídka není na webu, protože skončila nebo byla stažena.",
  job_until: "Poslední den musí být od dneška nejvýš za rok.",
  ads_full: "Víc než dvě stě reklam přidat nejde. Nejdřív nějakou smažte.",
  discount_until: "Poslední den už byl. Vyberte dnešek nebo pozdější den.",
  discount_taken:
    "Sleva s tímhle kódem už běží. Zvolte jiný kód, nebo ji ukončete.",
  mail_texts: "Žádné pole nesmí být prázdné ani delší než 600 znaků.",
  mail_address: "Zkontrolujte adresu pro zkušební e-mail.",
  mail_limit:
    "Za den jde poslat nejvýš 30 zkušebních e-mailů. Zkuste to zítra.",
  mail_off: "Služba pro e-maily není nastavená.",
  mail_failed:
    "Služba pro e-maily zprávu odmítla. Zkontrolujte adresu, nebo to zkuste později.",
  days: "Délka blokace je 1 až 365 dní.",
};

export function problemOf(error: unknown): string {
  const { code, message = "" } = (error ?? {}) as {
    code?: string;
    message?: string;
  };
  if (code === "P0002") {
    return "Mezitím se to změnilo. Načtěte stránku znovu.";
  }
  return (
    PROBLEMS[message] ??
    (code === "42501"
      ? "Na tohle nemáte práva správce."
      : "Uložení se nepovedlo. Zkuste to znovu.")
  );
}

/** The administration is Czech whatever language the site is in. */
export const czechDate = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleDateString("cs", { dateStyle: "medium" })
    : "nikdy";
export const czechTime = (value: string) =>
  new Date(value).toLocaleString("cs", {
    dateStyle: "medium",
    timeStyle: "short",
  });
