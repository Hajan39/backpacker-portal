import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { type FormEvent, lazy, Suspense, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { ErrorMessage } from "@/components/common/error-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import { Textarea } from "@/components/ui/textarea";
import { clearDraft, saveDraft, useDraft } from "@/hooks/use-draft";
import { uploadPhotos } from "@/services/photos-service";
import {
  createTravelLog,
  updateTravelLog,
} from "@/services/travel-logs/travel-logs-service";
import { refresh } from "@/settings/refresh";
import type { TravelLog, TravelLogKind } from "@/types/travel-logs";
import { languageOptions, versionsOf } from "@/utils/story-versions";
import { showSuccess } from "@/utils/toast";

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
const DRAFT = "story";
const KINDS = ["story", "article"] as const;

type Version = { language: string; title: string; content: string };
type Values = Version & {
  kind: TravelLogKind;
  location: string;
  photos: string[];
  versions: Version[];
};

const valuesOf = (log: TravelLog, language: string): Values => ({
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
};

function VersionFields({ id, value, taken, onChange }: VersionFieldsProps) {
  const { t, i18n } = useTranslation();
  const languages = languageOptions(i18n.resolvedLanguage ?? "en").filter(
    ({ code }) => !taken.includes(code)
  );
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-language`}>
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
        <Label htmlFor={`${id}-title`}>{t("travelLogs.form.title")} *</Label>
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
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-content`}>{t("travelLogs.form.story")} *</Label>
        <Textarea
          aria-describedby="travel-log-format"
          id={`${id}-content`}
          lang={value.language}
          maxLength={MAX_TEXT}
          onChange={(event) => onChange({ content: event.target.value })}
          placeholder={t("travelLogs.form.storyPlaceholder")}
          required
          rows={12}
          value={value.content}
        />
      </div>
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
  const draft = useDraft<Values>(log ? undefined : DRAFT, userId);
  const [files, setFiles] = useState<File[]>([]);
  const [missing, setMissing] = useState<string | null>(null);
  // Read once: the page loads the story again when the session is renewed, and
  // what the author has typed meanwhile must stay.
  const [values, setValues] = useState<Values>(() =>
    log
      ? valuesOf(log, language)
      : {
          kind: "story",
          title: "",
          content: "",
          language,
          location: "",
          photos: [],
          versions: [],
          ...draft,
        }
  );

  const change = (next: Partial<Values>) => {
    const all = { ...values, ...next };
    setValues(all);
    if (!log) {
      saveDraft(DRAFT, userId, all);
    }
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
      return log
        ? updateTravelLog(log.id, data)
        : createTravelLog({ ...data, user_id: userId });
    },
    onSuccess: (saved) => {
      if (!log) {
        clearDraft(DRAFT, userId);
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

  const problem =
    missing ??
    (save.isError
      ? t(
          log
            ? "travelLogs.errors.updateFailed"
            : "travelLogs.errors.createFailed"
        )
      : null);

  return (
    <form className="space-y-6" onSubmit={submit}>
      <fieldset className="space-y-1.5">
        <legend className="font-medium text-sm">
          {t("travelLogs.form.kind")}
        </legend>
        <Segmented>
          {KINDS.map((kind) => (
            <SegmentedItem
              aria-pressed={values.kind === kind}
              key={kind}
              onClick={() => change({ kind })}
            >
              {t(`travelLogs.kind.${kind}`)}
            </SegmentedItem>
          ))}
        </Segmented>
        <p className="text-muted-foreground text-sm">
          {t(`travelLogs.form.${values.kind}Hint`)}
        </p>
      </fieldset>

      <VersionFields
        id="travel-log"
        onChange={change}
        taken={values.versions.map((version) => version.language)}
        value={values}
      />
      <p className="text-muted-foreground text-sm" id="travel-log-format">
        {t("travelLogs.form.format")}
      </p>

      {values.versions.map((version, index) => (
        <div
          className="space-y-4 border-border border-l-2 pl-4"
          key={`${formId}-${version.language}`}
        >
          <VersionFields
            id={`travel-log-${index}`}
            onChange={(next) => changeVersion(index, next)}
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
            <Plus aria-hidden="true" />
            {t("travelLogs.form.addLanguage")}
          </Button>
          <p className="text-muted-foreground text-sm">
            {t("travelLogs.form.languageHint")}
          </p>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="travel-log-location">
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
        <p className="font-medium text-sm">{t("listings.form.photos")}</p>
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

      {problem && <ErrorMessage message={problem} />}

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
            if (!log) {
              clearDraft(DRAFT, userId);
            }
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
