import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import {
  type FormEvent,
  lazy,
  type ReactNode,
  Suspense,
  useId,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { ErrorMessage } from "@/components/common/error-message";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { clearDraft, saveDraft, useDraft } from "@/hooks/use-draft";
import { forgetPhotos, uploadPhotos } from "@/services/photos-service";
import {
  createTravelLog,
  updateTravelLog,
} from "@/services/travel-logs/travel-logs-service";
import {
  noteStoryWriting,
  storyRefusal,
} from "@/services/travel-logs/writing-service";
import { refresh } from "@/settings/refresh";
import type { TravelLog, TravelLogKind } from "@/types/travel-logs";
import { languageOptions, versionsOf } from "@/utils/story-versions";
import { showSuccess } from "@/utils/toast";
import { AuthorLinks } from "./author-links";
import { SimilarStories } from "./similar-stories";
import { StoryEditor } from "./story-editor";

const ImageGalleryUpload = lazy(() =>
  import("@/components/forms/image-gallery-upload").then((m) => ({
    default: m.ImageGalleryUpload,
  }))
);
const MAX_PHOTOS = 10;
// As in the database, see 20261230100300_approve_posts.sql.
const MAX_VERSIONS = 3;
const MAX_TITLE = 200;
const MAX_TEXT = 20_000;
/** A longer pause between two letters is not writing. */
const PAUSE_SECONDS = 60;
const KINDS = ["story", "article"] as const;

const REFUSED: Record<string, string> = {
  limit: "auth.errors.rateLimit",
  same_text: "travelLogs.refused.same_text",
  text_empty: "travelLogs.refused.text_empty",
  text_repeats: "travelLogs.refused.text_repeats",
  mostly_links: "travelLogs.refused.mostly_links",
  confirm_email: "travelLogs.refused.confirm_email",
  bad_photo: "listings.form.uploadError",
};

type Version = { language: string; title: string; content: string };
/** Seconds spent writing and the most letters pasted at once. */
type Pace = { seconds: number; pasted: number };
type Values = Version & {
  pace: Pace;
  kind: TravelLogKind;
  location: string;
  photos: string[];
  versions: Version[];
};

const NO_PACE: Pace = { seconds: 0, pasted: 0 };

const valuesOf = (log: TravelLog, language: string): Values => ({
  pace: NO_PACE,
  kind: log.kind as TravelLogKind,
  title: log.title,
  content: log.content ?? "",
  language: log.language ?? language,
  location: log.location ?? "",
  photos: log.photos ?? [],
  versions: Object.entries(versionsOf(log)).map(([code, text]) => ({
    language: code,
    ...text,
  })),
});

type VersionFieldsProps = {
  id: string;
  value: Version;
  /** Languages of the other versions. */
  taken: string[];
  onChange: (change: Partial<Version>) => void;
  onPaste: (letters: number) => void;
  /** Shown under the title. */
  children?: ReactNode;
};

function VersionFields({
  id,
  value,
  taken,
  onChange,
  onPaste,
  children,
}: VersionFieldsProps) {
  const { t, i18n } = useTranslation();
  const languages = languageOptions(i18n.resolvedLanguage ?? "en").filter(
    ({ code }) => !taken.includes(code)
  );
  return (
    <>
      <div className="space-y-1.5">
        <Label help="story.language" htmlFor={`${id}-language`}>
          {t("travelLogs.form.language")}
        </Label>
        <NativeSelect
          id={`${id}-language`}
          onChange={(event) => onChange({ language: event.target.value })}
          value={value.language}
        >
          {languages.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label help="story.title" htmlFor={`${id}-title`} required>
          {t("travelLogs.form.title")}
        </Label>
        <Input
          id={`${id}-title`}
          lang={value.language}
          maxLength={MAX_TITLE}
          onChange={(event) => onChange({ title: event.target.value })}
          placeholder={t("travelLogs.form.titlePlaceholder")}
          required
          value={value.title}
        />
      </div>
      {children}
      <StoryEditor
        id={id}
        lang={value.language}
        maxLength={MAX_TEXT}
        onChange={(content) => onChange({ content })}
        onPaste={onPaste}
        title={value.title}
        value={value.content}
      />
    </>
  );
}

type TravelLogFormProps = {
  userId: string;
  /** Missing for a new one. */
  log?: TravelLog;
  onSuccess: () => void;
  onCancel: () => void;
};

/** A story or an article. Nothing is published here: the database makes it wait. */
export function TravelLogForm({
  userId,
  log,
  onSuccess,
  onCancel,
}: TravelLogFormProps) {
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const formId = useId();
  const language = i18n.resolvedLanguage ?? "en";
  // A changed story keeps its own draft, until somebody saves another version of it.
  const [name] = useState(() =>
    log ? `story:${log.id}:${log.updated_at}` : "story"
  );
  const draft = useDraft<Values>(name, userId);
  const lastLetter = useRef(0);
  const [files, setFiles] = useState<File[]>([]);
  const [missing, setMissing] = useState<string | null>(null);
  // Read once: the page loads the story again when the session is renewed, and
  // what the author has typed meanwhile must stay.
  const [values, setValues] = useState<Values>(() => ({
    ...(log
      ? valuesOf(log, language)
      : {
          pace: NO_PACE,
          kind: "story" as const,
          title: "",
          content: "",
          language,
          location: "",
          photos: [],
          versions: [],
        }),
    ...draft,
  }));

  const keep = (all: Values) => {
    setValues(all);
    saveDraft(name, userId, all);
  };
  const change = (next: Partial<Values>) => {
    const now = Date.now();
    const pause = (now - lastLetter.current) / 1000;
    lastLetter.current = now;
    const { seconds, pasted } = values.pace;
    keep({
      ...values,
      pace: { seconds: seconds + (pause < PAUSE_SECONDS ? pause : 0), pasted },
      ...next,
    });
  };
  const paste = (letters: number) => {
    const { seconds, pasted } = values.pace;
    keep({ ...values, pace: { seconds, pasted: Math.max(pasted, letters) } });
  };
  const changeVersion = (index: number, next: Partial<Version>) =>
    change({
      versions: values.versions.map((version, at) =>
        at === index ? { ...version, ...next } : version
      ),
    });
  const used = [values.language, ...values.versions.map((v) => v.language)];

  const save = useMutation({
    mutationFn: async (publish: boolean) => {
      const data = {
        kind: values.kind,
        title: values.title.trim(),
        content: values.content.trim(),
        language: values.language,
        location: values.location.trim(),
        translations: Object.fromEntries(
          values.versions.map((version) => [
            version.language,
            { title: version.title.trim(), content: version.content.trim() },
          ])
        ),
        photos: [...values.photos, ...(await uploadPhotos(files, userId))],
        visibility: publish ? "WAITING" : "PRIVATE",
      };
      if (!log) {
        return createTravelLog({ ...data, user_id: userId });
      }
      const saved = await updateTravelLog(log.id, data);
      await forgetPhotos(log.photos ?? [], data.photos);
      return saved;
    },
    onSuccess: (saved) => {
      clearDraft(name, userId);
      if (saved.visibility === "WAITING") {
        // The story is saved whether or not this arrives.
        void noteStoryWriting(saved.id, {
          pasted: values.pace.pasted,
          // Of a changed story only the last part was seen.
          seconds: log ? undefined : values.pace.seconds,
        });
      }
      refresh(queryClient, "stories");
      if (saved.visibility !== "PUBLIC") {
        showSuccess(
          t(
            saved.visibility === "WAITING"
              ? "travelLogs.sent"
              : "travelLogs.kept"
          )
        );
      }
      onSuccess();
    },
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const texts = [values, ...values.versions];
    if (texts.some(({ title }) => !title.trim())) {
      setMissing(t("travelLogs.errors.titleRequired"));
      return;
    }
    if (texts.some(({ content }) => !content.trim())) {
      setMissing(t("travelLogs.errors.contentRequired"));
      return;
    }
    setMissing(null);
    const { submitter } = event.nativeEvent as SubmitEvent;
    save.mutate(submitter?.getAttribute("value") !== "keep");
  };

  const failed = log
    ? "travelLogs.errors.updateFailed"
    : "travelLogs.errors.createFailed";
  const refusal = save.isError ? storyRefusal(save.error) : null;
  const refused = refusal && t(REFUSED[refusal.key] ?? failed);
  const problem = missing ?? refused;

  return (
    <form className="space-y-6" onSubmit={submit}>
      <Choice
        help="story.kind"
        label={t("travelLogs.form.kind")}
        name="kind"
        onChange={(kind) => change({ kind })}
        options={KINDS.map((value) => ({
          value,
          label: t(`travelLogs.kind.${value}`),
        }))}
        value={values.kind}
      />

      <VersionFields
        id="travel-log"
        onChange={change}
        onPaste={paste}
        taken={values.versions.map((version) => version.language)}
        value={values}
      >
        <SimilarStories
          except={log?.id}
          place={values.location}
          title={values.title}
        />
      </VersionFields>

      {values.versions.map((version, index) => (
        <div
          className="space-y-4 border-border border-l-2 pl-4"
          key={`${formId}-${version.language}`}
        >
          <VersionFields
            id={`travel-log-${index}`}
            onChange={(next) => changeVersion(index, next)}
            onPaste={paste}
            taken={used.filter((code) => code !== version.language)}
            value={version}
          />
          <Button
            onClick={() =>
              change({
                versions: values.versions.filter((_, at) => at !== index),
              })
            }
            size="sm"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" />
            {t("travelLogs.form.removeLanguage")}
          </Button>
        </div>
      ))}
      {values.versions.length < MAX_VERSIONS && (
        <div className="space-y-1.5">
          <Button
            onClick={() => {
              const next = languageOptions(language).find(
                ({ code }) => !used.includes(code)
              );
              if (next) {
                change({
                  versions: [
                    ...values.versions,
                    {
                      // English is what most readers of the site understand.
                      language: used.includes("en") ? next.code : "en",
                      title: "",
                      content: "",
                    },
                  ],
                });
              }
            }}
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" className="mr-2 size-4" />
            {t("travelLogs.form.addLanguage")}
          </Button>
        </div>
      )}

      <div className="space-y-1.5">
        <Label help="story.location" htmlFor="travel-log-location">
          {t("travelLogs.form.location")}
        </Label>
        <Input
          id="travel-log-location"
          maxLength={MAX_TITLE}
          onChange={(event) => change({ location: event.target.value })}
          placeholder={t("travelLogs.form.locationPlaceholder")}
          value={values.location}
        />
      </div>

      <div className="space-y-1.5">
        <Label asChild help="story.photos">
          <p>{t("listings.form.photos")}</p>
        </Label>
        <Suspense fallback={null}>
          <ImageGalleryUpload
            files={files}
            images={values.photos}
            maxImages={MAX_PHOTOS}
            onChange={(photos, chosen) => {
              setFiles(chosen);
              change({ photos });
            }}
          />
        </Suspense>
      </div>

      <AuthorLinks />

      {problem && (
        <div className="space-y-2">
          <ErrorMessage message={problem} />
          {!missing && refusal?.existing && (
            <Button asChild variant="outline">
              <Link
                params={{ logId: refusal.existing.id }}
                target={refusal.existing.mine ? undefined : "_blank"}
                to={
                  refusal.existing.mine
                    ? "/travel-logs/$logId/edit"
                    : "/travel-logs/$logId"
                }
              >
                {t(
                  refusal.existing.mine
                    ? "travelLogs.similar.editMine"
                    : "travelLogs.card.readMore"
                )}
              </Link>
            </Button>
          )}
        </div>
      )}

      <DataNote>
        {t(
          log?.visibility === "PUBLIC"
            ? "travelLogs.form.editWarning"
            : "travelLogs.form.approval"
        )}
      </DataNote>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button loading={save.isPending} type="submit" value="send">
          {t("travelLogs.form.send")}
        </Button>
        <Button
          disabled={save.isPending}
          type="submit"
          value="keep"
          variant="outline"
        >
          {t("travelLogs.form.keep")}
        </Button>
        <Button
          onClick={() => {
            clearDraft(name, userId);
            onCancel();
          }}
          type="button"
          variant="ghost"
        >
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
