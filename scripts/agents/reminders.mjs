/** What belongs to a change of a file, said once in a session. */
const RULES = [
  {
    topic: "texts",
    file: /(^|\/)public\/locales\/[^/]+\/[^/]+\.json$/,
    text: "Texts: all 16 languages need the same keys, placeholders and their plural forms. After a change of `activity` run `npm run i18n:notifications`. Check: npx vitest run src/settings/locales.test.ts",
  },
  {
    topic: "migration",
    file: /(^|\/)supabase\/migrations\//,
    text: "Migration: read supabase/AGENTS.md. Then `npm run db:reset`, `npm run db:lint`, `npm run db:test` and `npm run db:types`. Test who is allowed and who is refused.",
  },
  {
    topic: "route",
    file: /(^|\/)src\/routes\//,
    text: "Route: a new address needs a rewrite in vercel.json. Check: npx vitest run tests/unit/agents.test.ts",
  },
  {
    topic: "api",
    file: /(^|\/)api\/[^/]+\.ts$/,
    text: "Server code: read api/AGENTS.md. The service key skips row level security, so check who asks. No more than 12 functions.",
  },
  {
    topic: "ui",
    file: /(^|\/)src\/components\/ui\//,
    text: "Shared component: it shows on every page. Read src/components/ui/AGENTS.md.",
  },
  {
    topic: "rules",
    file: /(^|\/)(biome\.jsonc|lefthook\.yml|tsconfig[\w.]*\.json|[\w-]+\.limits\.json|\.claude\/settings\.json|\.github\/workflows\/[^/]+)$/,
    text: "This file holds quality rules. They may get stricter; weakening one needs the approval of the owner and a reason in the pull request.",
  },
];

export const remindersFor = (path) =>
  RULES.filter(({ file }) => file.test(path.replaceAll("\\", "/")));
