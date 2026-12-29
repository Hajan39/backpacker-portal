import type { SetupState } from "@/services/admin/setup-state";

/** Null when it could not be found out. */
export type ItemState = "done" | "todo" | "broken" | null;
export type SetupItem = {
  id: string;
  title: string;
  state: ItemState;
  /** What was found, in one sentence. */
  found: string;
  why: string;
  /** The site works without it and it costs money or brings it. */
  optional?: boolean;
  steps: string[];
  links: [label: string, href: string][];
};

const REPO = "https://github.com/Hajan39/backpacker-portal";
const VERCEL: [string, string] = [
  "Proměnné ve Vercelu",
  "https://vercel.com/hajan39s-projects/backpacker-portal/settings/environment-variables",
];
const SUPABASE: [string, string] = [
  "Projekt v Supabase",
  "https://supabase.com/dashboard/project/ywxpegrotohnswhlhjyg",
];
const REDEPLOY =
  "Web znovu nasaďte (Deployments, tři tečky, Redeploy). Proměnné platí až od nového nasazení.";
const DAY = 86_400_000;
const STALE_BACKUP_DAYS = 3;
const STALE_JOBS_DAYS = 3;
const BLOCKED = "Nepodařilo se zjistit. Zkuste to za chvíli znovu.";

const issue = (number: number): [string, string] => [
  `Úkol #${number}`,
  `${REPO}/issues/${number}`,
];
const daysSince = (date: string, now: number) =>
  Math.floor((now - Date.parse(date)) / DAY);

/** Things nobody can look up: done once the owner closes the issue. */
const byIssue = (issues: number[] | null, number: number) => {
  if (!issues) {
    return { state: null, found: BLOCKED };
  }
  return issues.includes(number)
    ? { state: "todo" as const, found: `Úkol #${number} je otevřený.` }
    : { state: "done" as const, found: `Úkol #${number} je uzavřený.` };
};

function backup({ backup: last }: SetupState, now: number) {
  if (!last) {
    return { state: null, found: BLOCKED };
  }
  if (last.state === "failed") {
    return { state: "broken" as const, found: "Poslední záloha selhala." };
  }
  if (last.state !== "done" || !last.at) {
    return {
      state: "todo" as const,
      found: "Data se nezálohují. Ukládá se jen struktura databáze.",
    };
  }
  const days = daysSince(last.at, now);
  return days > STALE_BACKUP_DAYS
    ? {
        state: "broken" as const,
        found: `Poslední záloha je ${days} dní stará.`,
      }
    : { state: "done" as const, found: "Poslední záloha proběhla v pořádku." };
}

function captcha({ captcha: { siteKey, enforced } }: SetupState) {
  if (enforced && !siteKey) {
    return {
      state: "broken" as const,
      found:
        "Supabase ochranu vyžaduje, ale web nemá klíč. Přihlášení heslem teď nefunguje.",
    };
  }
  if (!siteKey) {
    return { state: "todo" as const, found: "Na webu chybí klíč." };
  }
  if (enforced === null) {
    return { state: null, found: BLOCKED };
  }
  return enforced
    ? {
        state: "done" as const,
        found: "Klíč je na webu a Supabase ho vyžaduje.",
      }
    : {
        state: "todo" as const,
        found: "Klíč na webu je. Ochranu ještě zapněte v Supabase.",
      };
}

function mail({ mail: state }: SetupState) {
  // A key that may only send cannot be asked about the domain.
  if (["verified", "restricted_api_key", "brevo"].includes(state)) {
    return { state: "done" as const, found: "Služba e-mailů je připojená." };
  }
  if (state === "unreachable") {
    return { state: null, found: BLOCKED };
  }
  return state === "off"
    ? { state: "todo" as const, found: "Chybí klíč služby pro e-maily." }
    : { state: "broken" as const, found: `Resend hlásí: ${state}.` };
}

function rules({ rules: types }: SetupState) {
  if (!types) {
    return { state: null, found: BLOCKED };
  }
  const missing = [
    types.includes("pull_request") ? null : "povinný pull request",
    types.includes("required_status_checks") ? null : "povinné kontroly",
  ].filter(Boolean);
  return missing.length > 0
    ? { state: "todo" as const, found: `Chybí: ${missing.join(" a ")}.` }
    : { state: "done" as const, found: "Obě pravidla jsou zapnutá." };
}

function boost({ boost: set }: SetupState) {
  if (set.onSale) {
    return { state: "done" as const, found: "Zvýraznění je v prodeji." };
  }
  const missing = [
    set.key === "none" ? "STRIPE_SECRET_KEY" : null,
    set.webhook ? null : "STRIPE_WEBHOOK_SECRET",
    set.price ? null : "BOOST_PRICE",
    set.vat ? null : "BOOST_VAT",
  ].filter(Boolean);
  if (missing.length > 0) {
    return {
      state: "todo" as const,
      found: `Není v prodeji. Chybí ${missing.join(", ")}.`,
    };
  }
  return {
    state: "todo" as const,
    found:
      set.key === "test"
        ? "Běží zkušební režim, koupit můžete jen vy. Pro ostrý prodej je potřeba ostrý klíč."
        : "Vše je zadané, ale prodej není spuštěný. Chybí BOOST_LIVE.",
  };
}

const flag = (on: boolean, name: string) =>
  on
    ? { state: "done" as const, found: "Nastaveno." }
    : { state: "todo" as const, found: `Chybí ${name}.` };

function imports({ newestJob }: SetupState, now: number) {
  if (!newestJob) {
    return { state: null, found: BLOCKED };
  }
  const days = daysSince(newestJob, now);
  return days > STALE_JOBS_DAYS
    ? {
        state: "broken" as const,
        found: `Poslední nová nabídka přibyla před ${days} dny.`,
      }
    : { state: "done" as const, found: "Nové nabídky přibývají." };
}

function testAdverts({ testAdverts: adverts }: SetupState) {
  if (!adverts) {
    return { state: null, found: BLOCKED };
  }
  return adverts.length > 0
    ? {
        state: "todo" as const,
        found: `Na tržišti: ${adverts.map(({ title }) => `„${title}“`).join(", ")}.`,
      }
    : {
        state: "done" as const,
        found: "Žádný zkušební inzerát na tržišti není.",
      };
}

/** In the order of importance. */
export const setupItems = (
  state: SetupState,
  now = Date.now()
): SetupItem[] => [
  {
    id: "backup",
    title: "Zálohy dat",
    ...backup(state, now),
    why: "Bez nich by se po chybě nebo smazání databáze nedaly obnovit účty, inzeráty ani zprávy.",
    steps: [
      "Na svém počítači spusťte age-keygen -o backup-key.txt. Soubor uložte do správce hesel a ještě na druhé místo. Bez něj zálohu nikdo neotevře.",
      "V hPanelu v části Advanced → SSH Access zapněte SSH, nastavte heslo a opište uživatele, adresu a port.",
      "Na počítači spusťte scripts/backup/setup-store.sh uživatel@adresa:port. Skript připraví složku a klíč, který umí jen zálohy.",
      "Na GitHubu přidejte proměnnou BACKUP_AGE_RECIPIENT (řádek začínající age1) a tajné údaje BACKUP_SSH_ADDRESS, BACKUP_SSH_KEY a BACKUP_SSH_KNOWN_HOSTS, které skript vypíše. Složku backup-store pak smažte.",
      "V Actions spusťte ručně Data Backup a zkontrolujte, že ve složce backups v hPanelu přibyl soubor.",
      "Vyzkoušejte obnovu do prázdného projektu podle README a uzavřete úkol #30.",
    ],
    links: [
      ["Nastavení na GitHubu", `${REPO}/settings/secrets/actions`],
      ["Data Backup", `${REPO}/actions/workflows/data-backup.yml`],
      ["Postup v README", `${REPO}#setting-it-up`],
      issue(30),
    ],
  },
  {
    id: "mail",
    title: "E-maily z webu",
    ...mail(state),
    why: "Bez nich nechodí upozornění ani odpovědi z formulářů.",
    steps: [
      "V Resend ověřte doménu backpackerportal.com a vytvořte klíč.",
      "Klíč uložte do Vercelu jako RESEND_API_KEY.",
      REDEPLOY,
    ],
    links: [["Resend", "https://resend.com/domains"], VERCEL],
  },
  {
    id: "admin-email",
    title: "Adresa pro zprávy z kontaktu",
    ...flag(state.adminEmail, "ADMIN_EMAIL"),
    why: "Na tuto adresu chodí zprávy z kontaktního formuláře.",
    steps: ["Do Vercelu přidejte ADMIN_EMAIL.", REDEPLOY],
    links: [VERCEL],
  },
  {
    id: "cron",
    title: "Pravidelné úlohy",
    ...flag(state.cron, "CRON_SECRET"),
    why: "Bez něj se neposílají pondělní přehledy práce ani denní upozornění.",
    steps: [
      "Do Vercelu přidejte CRON_SECRET s dlouhou náhodnou hodnotou.",
      REDEPLOY,
    ],
    links: [VERCEL],
  },
  {
    id: "captcha",
    title: "Ochrana přihlášení proti robotům",
    ...captcha(state),
    why: "Zabrání hromadnému zakládání účtů a zkoušení hesel. Turnstile má bezplatnou verzi.",
    steps: [
      "V Cloudflare vytvořte Turnstile widget pro backpackerportal.com.",
      "Site key uložte do Vercelu jako VITE_TURNSTILE_SITE_KEY.",
      REDEPLOY,
      "Vyzkoušejte, že se dá přihlásit.",
      "Teprve potom zapněte v Supabase (Authentication, Attack Protection) CAPTCHA a vložte Secret key. V opačném pořadí by se nikdo nepřihlásil heslem.",
      "Znovu vyzkoušejte přihlášení, registraci a obnovu hesla.",
    ],
    links: [
      ["Cloudflare", "https://dash.cloudflare.com/?to=/:account/turnstile"],
      VERCEL,
      SUPABASE,
      issue(47),
    ],
  },
  {
    id: "rules",
    title: "Pravidla pro hlavní větev",
    ...rules(state),
    why: "Teď se dá změna dostat na ostrý web i bez zelených kontrol.",
    steps: [
      "Otevřete pravidlo Main.",
      "Zapněte Require a pull request before merging.",
      "Zapněte Require status checks to pass a přidejte Lint & Type Check, Unit Tests, Build, E2E smoke (mocked backend), Database a Signed-in flows.",
      "Počet schválení nechte na 0, pokud na webu pracujete sami. Vlastní pull request si na GitHubu schválit nemůžete.",
    ],
    links: [["Pravidlo Main", `${REPO}/settings/rules/30266502`], issue(23)],
  },
  {
    id: "lawyer",
    title: "Kontrola podmínek a ochrany údajů",
    ...byIssue(state.issues, 35),
    why: "Podmínky a zásady soukromí zatím žádný právník nečetl. Se službami, které zpracovávají údaje členů, musíte mít uzavřenou smlouvu o zpracování.",
    steps: [
      "Pošlete právníkovi českou a anglickou verzi podmínek a zásad soukromí.",
      "Ověřte, že máte přijaté podmínky zpracování osobních údajů u Supabase, Vercelu, Resendu, Sentry a Google Analytics.",
      "Ověřte přesné znění zápisu v živnostenském rejstříku a zda jste plátce DPH. Obojí patří na stránku s kontaktem.",
      "Smažte v administraci zprávy z kontaktního formuláře starší než tři roky.",
      "Změny zapište do úkolu #35.",
      "Až budou na webu, úkol uzavřete. Tady se pak odškrtne sám.",
    ],
    links: [
      ["Podmínky použití", "/legal/terms-of-service"],
      ["Zásady soukromí", "/legal/privacy-policy"],
      issue(35),
    ],
  },
  {
    id: "test-adverts",
    title: "Zkušební inzeráty",
    ...testAdverts(state),
    why: "Inzeráty s názvem začínajícím „Test“ vidí návštěvníci i AI asistenti.",
    steps: ["Pokud jsou zkušební, smažte je ve svých inzerátech."],
    links: [
      ...(state.testAdverts ?? []).map(({ id, title }): [string, string] => [
        title,
        `/marketplace/listings/${id}`,
      ]),
      ["Moje inzeráty", "/me/listings"],
    ],
  },
  {
    id: "push",
    title: "Upozornění do prohlížeče",
    ...flag(state.push, "dvojice klíčů VAPID"),
    why: "Bez klíčů se přepínač upozornění členům neukazuje.",
    steps: [
      "Na svém počítači spusťte npx web-push generate-vapid-keys.",
      "Obě hodnoty uložte do Vercelu jako VITE_VAPID_PUBLIC_KEY a VAPID_PRIVATE_KEY.",
      REDEPLOY,
    ],
    links: [VERCEL],
  },
  {
    id: "app",
    title: "Aplikace pro Android a iOS",
    optional: true,
    ...flag(state.appPush, "účet, kterým server posílá upozornění do aplikací"),
    why: "Web funguje i bez aplikací. Bez těchto kroků by se v nich nedalo přihlásit přes Google a z e-mailů by se neotevíraly.",
    steps: [
      "Projděte seznam kroků v návodu. Je v něm, kde vzít každou hodnotu a co stojí peníze.",
      "Do Vercelu uložte FCM_SERVICE_ACCOUNT, ANDROID_CERT_SHA256 a APPLE_TEAM_ID.",
      "Ve Vercelu ve Firewallu přidejte pravidla App API a App links s akcí Bypass přesně podle návodu.",
      REDEPLOY,
    ],
    links: [["Návod", `${REPO}/blob/main/docs/mobile-app.md`], VERCEL],
  },
  {
    id: "imports",
    title: "Import nabídek práce",
    ...imports(state, now),
    why: "Nabídky z jiných webů se stahují každý den.",
    steps: ["Podívejte se na GitHubu, proč poslední běh selhal."],
    links: [["Běhy importu", `${REPO}/actions/workflows/scrape-jobs.yml`]],
  },
  {
    id: "boost",
    title: "Placené zvýraznění inzerátů",
    optional: true,
    ...boost(state),
    why: "Prodejci si budou moci zaplatit týden v označeném rámečku na tržišti.",
    steps: [
      "Rozhodněte o ceně a s účetním o DPH a dokladech.",
      "Nechte zkontrolovat podmínky, vracení peněz a doplnění zásad soukromí o Stripe.",
      "Ve Stripe vytvořte zkušební klíč a webhook na https://www.backpackerportal.com/api/boost. Seznam událostí je v návodu.",
      "Do Vercelu uložte STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, BOOST_PRICE (například 99.00 CZK) a BOOST_VAT (none, nebo included).",
      REDEPLOY,
      "Zkuste nákup se zkušební kartou podle návodu.",
      "Vyměňte klíč i webhook za ostré a přidejte BOOST_LIVE s hodnotou 1.",
    ],
    links: [
      ["Návod", `${REPO}/blob/main/docs/boost.md`],
      ["Stripe", "https://dashboard.stripe.com"],
      VERCEL,
      ["Objednávky", "/admin/boosts"],
      issue(66),
    ],
  },
  {
    id: "sign-in-mail",
    title: "Přihlašovací e-maily z administrace",
    optional: true,
    ...(state.signInMail
      ? {
          state: "done" as const,
          found:
            "Klíč je na webu. Jestli je Send Email Hook zapnutý, odsud zjistit nejde.",
        }
      : {
          state: "todo" as const,
          found: "Posílá je Supabase podle vlastních šablon.",
        }),
    why: "Potvrzení registrace, nové heslo a změna adresy pak půjdou upravit v administraci jako ostatní e-maily.",
    steps: [
      "V Supabase otevřete Authentication, Hooks a přidejte Send Email hook typu HTTPS s adresou https://www.backpackerportal.com/api/send-email?do=sign-in. Nechte ho zatím vypnutý.",
      "Vygenerujte tam secret a uložte ho do Vercelu jako SEND_EMAIL_HOOK_SECRET.",
      REDEPLOY,
      "Pokud máte ve Vercelu v části Firewall zapnutou Bot Protection, přidejte tam jako první vlastní pravidlo s akcí Bypass pro cestu /api/send-email a metodu POST. Jinak by mohla požadavky ze Supabase odmítat. Podpis požadavku si web ověřuje sám.",
      "Teprve potom hook zapněte. V opačném pořadí by se nikdo nezaregistroval.",
      "Zkuste registraci a obnovu hesla. Kdyby e-mail nepřišel, hook vypněte a Supabase je pošle samo jako dřív.",
    ],
    links: [SUPABASE, VERCEL, ["E-maily", "/admin/emails"]],
  },
  {
    id: "passwords",
    title: "Kontrola uniklých hesel",
    optional: true,
    ...byIssue(state.issues, 36),
    why: "Supabase odmítne heslo, které už někde uniklo. Je to jen v placeném tarifu.",
    steps: [
      "Rozhodněte, jestli chcete placený tarif Supabase.",
      "Po přechodu zapněte v části Authentication ochranu proti uniklým heslům.",
      "Zkuste se zaregistrovat se známým uniklým heslem, má být odmítnuto.",
      "Uzavřete úkol #36.",
    ],
    links: [SUPABASE, issue(36)],
  },
];
