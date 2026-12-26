import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PageLayout } from "@/components/common/page-layout";
import { Field, fieldClass } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  type CheckStatus,
  checkProblem,
  type EmployerCheck,
  type EmployerCheckDraft,
  myEmployerChecks,
  requestEmployerCheck,
  withdrawEmployerCheck,
} from "@/services/employers/employer-checks-service";
import { COMMON_COUNTRIES, countryName } from "@/utils/job-format";

const EMPTY: EmployerCheckDraft = {
  name: "",
  town: "",
  country: "",
  registerUrl: "",
  website: "",
  position: "",
  note: "",
};

const draftOf = (check: EmployerCheck): EmployerCheckDraft => ({
  name: check.name,
  town: check.town,
  country: check.country_code,
  registerUrl: check.register_url,
  website: check.website ?? "",
  position: check.position,
  note: check.note ?? "",
});

const TEXTS = [
  ["name", "form.name", 100, true],
  ["town", "form.town", 80, true],
  ["position", "check.position", 80, true],
  ["registerUrl", "check.register", 500, true],
  ["website", "check.website", 500, false],
] as const;

function CheckForm({
  check,
  onSaved,
}: {
  check?: EmployerCheck;
  onSaved: () => void;
}) {
  const { t, i18n } = useTranslation("employers");
  const [draft, setDraft] = useState(check ? draftOf(check) : EMPTY);
  const send = useMutation({
    mutationFn: () => requestEmployerCheck(draft, check?.id),
    onSuccess: () => {
      toast.success(t("check.sent"));
      onSaved();
    },
  });
  const set = (patch: Partial<EmployerCheckDraft>) => {
    send.reset();
    setDraft((previous) => ({ ...previous, ...patch }));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send.mutate();
  };
  const problem = send.isError ? checkProblem(send.error) : null;

  return (
    <Card className="p-5">
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          {TEXTS.map(([name, label, maxLength, required]) => (
            <Field key={name} label={t(label)}>
              <input
                className={fieldClass}
                inputMode={maxLength === 500 ? "url" : undefined}
                maxLength={maxLength}
                onChange={(event) => set({ [name]: event.target.value })}
                required={required}
                value={draft[name]}
              />
            </Field>
          ))}
          <Field label={t("list.country")}>
            <NativeSelect
              onChange={(event) => set({ country: event.target.value })}
              required
              value={draft.country}
            >
              <option value="">{t("form.choose")}</option>
              {[...new Set([...COMMON_COUNTRIES, draft.country])]
                .filter(Boolean)
                .map((code) => (
                  <option key={code} value={code}>
                    {countryName(code, i18n.language)}
                  </option>
                ))}
            </NativeSelect>
          </Field>
        </div>
        <Field hint={t("check.noteHint")} label={t("check.note")}>
          <textarea
            className={fieldClass}
            maxLength={1000}
            onChange={(event) => set({ note: event.target.value })}
            rows={3}
            value={draft.note}
          />
        </Field>
        <p className="text-muted-foreground text-sm">{t("check.private")}</p>
        {problem && (
          <p className="text-danger text-sm" role="alert">
            {t(problem === "invalid" ? "errors.invalid" : `check.${problem}`)}
          </p>
        )}
        <Button loading={send.isPending} type="submit">
          {t("check.submit")}
        </Button>
      </form>
    </Card>
  );
}

const EmployerCheckPage: React.FC = () => {
  const { t, i18n } = useTranslation("employers");
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const userId = currentUser?.id ?? "";
  const [changing, setChanging] = useState<EmployerCheck | null>(null);
  const [leaving, setLeaving] = useState<EmployerCheck | null>(null);
  const {
    data: checks = [],
    isError,
    refetch,
  } = useQuery({
    queryKey: ["employer-checks", "mine", userId],
    queryFn: () => myEmployerChecks(userId),
    enabled: Boolean(userId),
  });
  const refresh = () => {
    setChanging(null);
    return queryClient.invalidateQueries({ queryKey: ["employer-checks"] });
  };
  const withdraw = useMutation({
    mutationFn: withdrawEmployerCheck,
    onSuccess: refresh,
    onError: () => toast.error(t("check.failed")),
  });

  return (
    <PageLayout
      description={t("check.intro")}
      maxWidth="lg"
      title={t("check.title")}
    >
      <SEOHead
        description={t("check.intro")}
        noIndex
        title={t("check.title")}
      />
      {isError && (
        <div className="mb-6" role="alert">
          <p className="mb-3 text-danger">{t("errors.load")}</p>
          <Button onClick={() => void refetch()} variant="outline">
            {t("translation:common.retry")}
          </Button>
        </div>
      )}
      <ul className="mb-6 space-y-3">
        {checks.map((check) => (
          <li key={check.id}>
            <Card className="gap-2 p-5" data-testid="employer-check">
              <h2 className="wrap-anywhere font-semibold text-foreground text-lg">
                {check.name}
              </h2>
              <p className="text-foreground text-sm">
                {check.town}, {countryName(check.country_code, i18n.language)}
                {" · "}
                <strong>{t(`check.${check.status as CheckStatus}`)}</strong>
              </p>
              {check.reason && (
                <p className="wrap-anywhere text-foreground text-sm">
                  {t("mine.reason", { reason: check.reason })}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  aria-label={t("check.change", { name: check.name })}
                  onClick={() => setChanging(check)}
                  size="sm"
                  variant="outline"
                >
                  {t("mine.edit")}
                </Button>
                <Button
                  aria-label={t("check.withdraw", { name: check.name })}
                  onClick={() => setLeaving(check)}
                  size="sm"
                  variant="outline"
                >
                  {t("mine.delete")}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <CheckForm
        check={changing ?? undefined}
        key={changing?.id ?? `new-${checks.length}`}
        onSaved={refresh}
      />
      <ConfirmDialog
        confirmLabel={t("mine.delete")}
        description={t("check.withdrawText")}
        onConfirm={() => leaving && withdraw.mutate(leaving.id)}
        onOpenChange={(open) => !open && setLeaving(null)}
        open={leaving !== null}
        title={t("check.withdrawTitle")}
        variant="destructive"
      />
    </PageLayout>
  );
};

export default EmployerCheckPage;
