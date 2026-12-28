import { LANGUAGES } from "@/utils/job-format";

export type StoryText = { title: string; content: string };
export type StoryVersions = Record<string, StoryText>;
type Story = {
  title: string;
  content: string | null;
  language: string | null;
  translations: unknown;
};

/** The languages the site knows, with their names for the reader. */
export const languageName = (code: string, reader: string): string =>
  new Intl.DisplayNames([reader], { type: "language" }).of(code) ?? code;
export const languageOptions = (reader: string) =>
  LANGUAGES.map((code) => ({ code, name: languageName(code, reader) })).sort(
    (a, b) => a.name.localeCompare(b.name, reader)
  );

/** The other versions; the database checks what is in the column. */
export const versionsOf = (story: Pick<Story, "translations">): StoryVersions =>
  (story.translations ?? {}) as StoryVersions;

/** The text in the language of the reader, or as the author wrote it. */
export function storyIn(
  story: Story,
  language: string
): StoryText & { language: string | undefined } {
  const version =
    story.language === language ? undefined : versionsOf(story)[language];
  return version
    ? { ...version, language }
    : {
        title: story.title,
        content: story.content ?? "",
        language: story.language ?? undefined,
      };
}
