import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PageLayout } from "@/components/common/page-layout";
import { Field, fieldClass, SafetyNote } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/auth/auth-context";
import { useCountries } from "@/hooks/use-location-data";
import {
  deleteExperience,
  type Experience,
  type ExperienceDraft,
  getVisibility,
  listExperiences,
  SECTIONS,
  type Section,
  SWITCHES,
  type Switch as SwitchKey,
  saveExperience,
  setVisible,
  years,
} from "@/services/experience/experience-service";
import { countryName } from "@/utils/job-format";

const MAX_YEAR = new Date().getFullYear();

const useRefresh = (userId: string) => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["experience", userId] }),
      queryClient.invalidateQueries({ queryKey: ["portfolio", userId] }),
    ]);
};

function EntryForm({
  userId,
  entry,
  onDone,
}: {
  userId: string;
  entry?: Experience;
  onDone: () => void;
}) {
  const { t, i18n } = useTranslation("experience");
  const language = i18n.resolvedLanguage ?? "en";
  const refresh = useRefresh(userId);
  const { countries } = useCountries();
  const [draft, setDraft] = useState<ExperienceDraft>({
    section: (entry?.section as Section) ?? "travel",
    title: entry?.title ?? "",
    country: entry?.country_code ?? "",
    from: String(entry?.from_year ?? ""),
    to: String(entry?.to_year ?? ""),
    details: entry?.details ?? "",
  });
  const set = (patch: Partial<ExperienceDraft>) =>
    setDraft((previous) => ({ ...previous, ...patch }));
  const save = useMutation({
    mutationFn: () => saveExperience(draft, entry?.id),
    onSuccess: async () => {
      await refresh();
      onDone();
    },
  });
  const yearField = (name: "from" | "to", min: string) => (
    <Field label={t(`form.${name}`)}>
      <input
        className={fieldClass}
        inputMode="numeric"
        max={MAX_YEAR}
        min={min}
        onChange={(event) => set({ [name]: event.target.value })}
        type="number"
        value={draft[name]}
      />
    </Field>
  );
  return (
    <Card className="p-5">
      <form
        className="space-y-4"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <Field label={t("form.section")}>
          <NativeSelect
            onChange={(event) =>
              set({ section: event.target.value as Section })
            }
            value={draft.section}
          >
            {SECTIONS.map((section) => (
              <option key={section} value={section}>
                {t(`sections.${section}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field hint={t("form.titleHint")} label={t("form.title")}>
          <input
            className={fieldClass}
            maxLength={100}
            minLength={2}
            onChange={(event) => set({ title: event.target.value })}
            required
            value={draft.title}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t("form.country")}>
            <NativeSelect
              onChange={(event) => set({ country: event.target.value })}
              value={draft.country}
            >
              <option value="">–</option>
              {Object.keys(countries ?? {})
                .map((code) => [code, countryName(code, language)] as const)
                .sort((a, b) => a[1].localeCompare(b[1], language))
                .map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
            </NativeSelect>
          </Field>
          {yearField("from", "1950")}
          {yearField("to", draft.from || "1950")}
        </div>
        <Field hint={t("form.detailsHint")} label={t("form.details")}>
          <textarea
            className={fieldClass}
            maxLength={1000}
            onChange={(event) => set({ details: event.target.value })}
            rows={3}
            value={draft.details}
          />
        </Field>
        {save.isError && (
          <p className="text-danger text-sm" role="alert">
            {t("failed")}
          </p>
        )}
        <div className="flex gap-2">
          <Button loading={save.isPending} type="submit">
            {t("translation:common.save")}
          </Button>
          <Button onClick={onDone} type="button" variant="outline">
            {t("translation:common.cancel")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function Switches({ userId }: { userId: string }) {
  const { t } = useTranslation("experience");
  const refresh = useRefresh(userId);
  const { data, isPending } = useQuery({
    queryKey: ["experience", userId, "visibility"],
    queryFn: () => getVisibility(userId),
  });
  const change = useMutation({
    mutationFn: ({ key, shown }: { key: SwitchKey; shown: boolean }) =>
      setVisible(userId, key, shown),
    onSuccess: refresh,
    onError: () => toast.error(t("failed")),
  });
  return (
    <Card className="gap-4 p-5">
      <div>
        <h2 className="font-semibold text-foreground text-lg">{t("shown")}</h2>
        <p className="text-foreground text-sm">{t("shownNote")}</p>
      </div>
      {SWITCHES.map((key) => {
        const section = SECTIONS.find((name) => key === `show_${name}`);
        const label = section
          ? t(`sections.${section}`)
          : t(`switches.${key as "in_search"}`);
        return (
          <div className="flex items-center justify-between gap-4" key={key}>
            <span className="text-foreground">{label}</span>
            <Switch
              aria-label={label}
              checked={
                change.isPending && change.variables.key === key
                  ? change.variables.shown
                  : (data?.[key] ?? false)
              }
              disabled={isPending || change.isPending}
              onCheckedChange={() =>
                change.mutate({ key, shown: !data?.[key] })
              }
            />
          </div>
        );
      })}
    </Card>
  );
}

function Entry({ entry, onEdit }: { entry: Experience; onEdit: () => void }) {
  const { t, i18n } = useTranslation("experience");
  const refresh = useRefresh(entry.member_id);
  const [asking, setAsking] = useState(false);
  const remove = useMutation({
    mutationFn: () => deleteExperience(entry.id),
    onSuccess: refresh,
    onError: () => toast.error(t("failed")),
  });
  return (
    <Card className="gap-2 p-5" data-testid="experience">
      <h3 className="wrap-anywhere font-semibold text-foreground">
        {entry.title}
      </h3>
      <p className="text-muted-foreground text-sm">
        {[
          t(`sections.${entry.section as Section}`),
          entry.country_code &&
            countryName(entry.country_code, i18n.resolvedLanguage ?? "en"),
          years(entry.from_year, entry.to_year),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {entry.hidden_at && (
        <p className="text-danger text-sm">{t("takenDown")}</p>
      )}
      {entry.details && (
        <p className="wrap-anywhere whitespace-pre-line text-foreground">
          {entry.details}
        </p>
      )}
      <div className="flex gap-2">
        <Button onClick={onEdit} size="sm" variant="outline">
          {t("translation:common.edit")}
        </Button>
        <Button onClick={() => setAsking(true)} size="sm" variant="outline">
          {t("translation:common.delete")}
        </Button>
      </div>
      <ConfirmDialog
        confirmLabel={t("translation:common.delete")}
        description={entry.title}
        onConfirm={() => remove.mutate()}
        onOpenChange={setAsking}
        open={asking}
        title={t("deleteTitle")}
        variant="destructive"
      />
    </Card>
  );
}

function Editor({ userId }: { userId: string }) {
  const { t } = useTranslation("experience");
  const [open, setOpen] = useState<string | null>(null);
  const close = () => setOpen(null);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["experience", userId, "own"],
    queryFn: () => listExperiences(userId),
  });
  return (
    <div className="space-y-6">
      <SafetyNote>{t("careful")}</SafetyNote>
      <Switches userId={userId} />
      {open === "new" ? (
        <EntryForm onDone={close} userId={userId} />
      ) : (
        <Button onClick={() => setOpen("new")}>{t("add")}</Button>
      )}
      {isPending && <p>{t("translation:common.loading")}</p>}
      {isError && (
        <div role="alert">
          <p className="mb-3 text-danger">{t("failed")}</p>
          <Button onClick={() => void refetch()} variant="outline">
            {t("translation:common.retry")}
          </Button>
        </div>
      )}
      {data?.map((entry) =>
        open === entry.id ? (
          <EntryForm
            entry={entry}
            key={entry.id}
            onDone={close}
            userId={userId}
          />
        ) : (
          <Entry
            entry={entry}
            key={entry.id}
            onEdit={() => setOpen(entry.id)}
          />
        )
      )}
      <Link
        className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
        params={{ uid: userId }}
        to="/users/$uid"
      >
        {t("preview")}
      </Link>
    </div>
  );
}

const ExperiencePage: React.FC = () => {
  const { t } = useTranslation("experience");
  const { currentUser } = useAuth();
  return (
    <PageLayout description={t("intro")} maxWidth="lg" title={t("title")}>
      <SEOHead description={t("intro")} noIndex title={t("title")} />
      {currentUser && <Editor key={currentUser.id} userId={currentUser.id} />}
    </PageLayout>
  );
};

export default ExperiencePage;
