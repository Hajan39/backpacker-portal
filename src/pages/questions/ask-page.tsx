import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { Field, fieldClass, SafetyNote } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { useCountries } from "@/hooks/use-location-data";
import { trackStep } from "@/services/analytics/steps";
import {
  getQuestion,
  postProblem,
  type Question,
  type QuestionDraft,
  saveQuestion,
} from "@/services/questions/questions-service";
import { countryName } from "@/utils/job-format";

function AskForm({ question }: { question?: Question }) {
  const { t, i18n } = useTranslation("questions");
  const language = i18n.resolvedLanguage ?? "en";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { countries } = useCountries();
  const [draft, setDraft] = useState<QuestionDraft>({
    title: question?.title ?? "",
    body: question?.body ?? "",
    country: question?.country_code ?? "",
    place: question?.place ?? "",
    context: question?.context ?? "",
    tags: question?.tags.join(", ") ?? "",
  });
  const save = useMutation({
    mutationFn: () =>
      saveQuestion(draft, question?.language ?? language, question?.id),
    onSuccess: async (id) => {
      trackStep("question_asked");
      await queryClient.invalidateQueries({ queryKey: ["questions"] });
      await navigate({ to: "/questions/$id", params: { id } });
    },
  });
  const set = (patch: Partial<QuestionDraft>) => {
    save.reset();
    setDraft((previous) => ({ ...previous, ...patch }));
  };
  const text = (
    name: "title" | "place" | "context" | "tags",
    maxLength: number,
    more: { hint?: string; required?: boolean; minLength?: number } = {}
  ) => {
    const { hint, ...rules } = more;
    return (
      <Field hint={hint} label={t(`form.${name}`)}>
        <input
          className={fieldClass}
          maxLength={maxLength}
          onChange={(event) => set({ [name]: event.target.value })}
          value={draft[name]}
          {...rules}
        />
      </Field>
    );
  };
  return (
    <Card className="p-5">
      <form
        className="space-y-4"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <SafetyNote>{t("public")}</SafetyNote>
        {text("title", 150, { required: true, minLength: 10 })}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("country")}>
            <NativeSelect
              onChange={(event) => set({ country: event.target.value })}
              required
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
          {text("place", 80)}
        </div>
        <Field label={t("form.body")}>
          <textarea
            className={fieldClass}
            maxLength={5000}
            onChange={(event) => set({ body: event.target.value })}
            rows={6}
            value={draft.body}
          />
        </Field>
        {text("context", 200, { hint: t("form.contextHint") })}
        {text("tags", 160, { hint: t("form.tagsHint") })}
        {save.isError && (
          <p className="text-danger text-sm" role="alert">
            {t(`problems.${postProblem(save.error)}`)}
          </p>
        )}
        <Button loading={save.isPending} type="submit">
          {t(question ? "translation:common.save" : "ask")}
        </Button>
      </form>
    </Card>
  );
}

const AskPage: React.FC = () => {
  const { t } = useTranslation("questions");
  const { edit }: { edit?: string } = useSearch({ from: "/questions/ask" });
  const { data, isPending } = useQuery({
    queryKey: ["questions", "one", edit],
    queryFn: () => getQuestion(edit ?? ""),
    enabled: Boolean(edit),
  });
  return (
    <PageLayout maxWidth="lg" title={t("askTitle")}>
      <SEOHead description={t("intro")} noIndex title={t("askTitle")} />
      {!edit && <AskForm />}
      {edit && isPending && <p>{t("translation:common.loading")}</p>}
      {data?.mine && <AskForm key={data.id} question={data} />}
      {edit && !isPending && !data?.mine && <p>{t("gone")}</p>}
    </PageLayout>
  );
};

export default AskPage;
