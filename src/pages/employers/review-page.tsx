import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Notice } from "@/components/common/notice";
import { PageLayout } from "@/components/common/page-layout";
import {
  fieldClass,
  labelClass,
  MonthSelect,
} from "@/components/employers/review-fields";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Choice } from "@/components/ui/choice";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCountries } from "@/hooks/use-location-data";
import {
  getEmployer,
  listOwnReviews,
  matchEmployers,
  type OwnReview,
  saveReview,
} from "@/services/employers/employers-service";
import {
  EMPLOYER_KINDS,
  EMPTY_DRAFT,
  type EmployerChoice,
  type ReviewDraft,
  reviewProblem,
  saveErrorKey,
  TEXT_MAX,
  TEXT_MIN,
} from "@/services/employers/review-form";
import { countryName } from "@/utils/job-format";
import { showSuccess } from "@/utils/toast";

const NEW_EMPLOYER: EmployerChoice = {
  name: "",
  town: "",
  country: "",
  kind: "",
};
const SCORES = [1, 2, 3, 4, 5].map((value) => ({
  value,
  label: String(value),
}));

const toDraft = (review: OwnReview): ReviewDraft => ({
  from: review.worked_from.slice(0, 7),
  to: review.worked_to.slice(0, 7),
  role: review.role,
  ratingPay: review.rating_pay,
  ratingConditions: review.rating_conditions,
  ratingAccommodation: review.rating_accommodation ?? 0,
  wouldReturn: review.would_return,
  text: review.text,
  showName: review.show_name,
});

function EmployerFields({
  employer,
  onChange,
}: {
  employer: EmployerChoice;
  onChange: (employer: EmployerChoice) => void;
}) {
  const { t, i18n } = useTranslation("employers");
  const { countries } = useCountries();
  const name = useDebouncedValue(employer.name.trim(), 300);
  const { data: matches = [] } = useQuery({
    queryKey: ["employer-matches", name, employer.country],
    queryFn: () => matchEmployers(name, employer.country),
    enabled: name.length >= 2,
  });
  const options = Object.keys(countries ?? {})
    .map((code) => [code, countryName(code, i18n.language)] as const)
    .sort((a, b) => a[1].localeCompare(b[1], i18n.language));

  return (
    <>
      <div>
        <Label
          className="mb-2 leading-5"
          help="employer.name"
          htmlFor="review-name"
          required
        >
          {t("form.name")}
        </Label>
        <input
          autoComplete="off"
          className={fieldClass}
          id="review-name"
          maxLength={100}
          onChange={(e) => onChange({ ...employer, name: e.target.value })}
          required
          value={employer.name}
        />
        {matches.length > 0 && (
          <div className="mt-2" data-testid="employer-matches">
            <p className="text-muted-foreground text-sm">
              {t("form.suggestions")}
            </p>
            <ul className="mt-1 space-y-1">
              {matches.map((match) => (
                <li key={match.slug}>
                  <button
                    className="min-h-11 w-full break-words rounded-xl border border-input bg-card px-3 py-2 text-left text-sm hover:bg-muted"
                    onClick={() =>
                      onChange({
                        slug: match.slug,
                        name: match.name,
                        town: match.town,
                        country: match.country_code,
                        kind: match.kind,
                      })
                    }
                    type="button"
                  >
                    {match.name}, {match.town},{" "}
                    {countryName(match.country_code, i18n.language)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div>
        <Label
          className="mb-2 leading-5"
          help="employer.town"
          htmlFor="review-town"
          required
        >
          {t("form.town")}
        </Label>
        <input
          className={fieldClass}
          id="review-town"
          maxLength={80}
          onChange={(e) => onChange({ ...employer, town: e.target.value })}
          required
          value={employer.town}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label
            className="mb-2 leading-5"
            help="common.country"
            htmlFor="review-country"
            required
          >
            {t("list.country")}
          </Label>
          <NativeSelect
            id="review-country"
            onChange={(e) => onChange({ ...employer, country: e.target.value })}
            required
            value={employer.country}
          >
            <option value="">{t("form.choose")}</option>
            {options.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      <Choice
        help="employer.kind"
        label={t("list.kind")}
        name="kind"
        onChange={(kind) => onChange({ ...employer, kind })}
        options={EMPLOYER_KINDS.map((value) => ({
          value,
          label: t(`kinds.${value}`),
        }))}
        required
        value={employer.kind as (typeof EMPLOYER_KINDS)[number]}
      />
    </>
  );
}

function ReviewForm({
  initialEmployer,
  review,
  own,
}: {
  initialEmployer: EmployerChoice;
  review?: OwnReview;
  own: OwnReview[];
}) {
  const { t, i18n } = useTranslation("employers");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [employer, setEmployer] = useState(initialEmployer);
  const [draft, setDraft] = useState(review ? toDraft(review) : EMPTY_DRAFT);
  const [problem, setProblem] = useState<string | null>(null);
  const set = (change: Partial<ReviewDraft>) =>
    setDraft((current) => ({ ...current, ...change }));
  const existing = review
    ? undefined
    : own.find((r) => employer.slug && r.employers?.slug === employer.slug);

  const save = useMutation({
    mutationFn: () => saveReview(employer, draft, review?.id),
    onSuccess: async () => {
      await Promise.all(
        [
          "employer-own-reviews",
          "employers",
          "employer",
          "employer-reviews",
        ].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))
      );
      showSuccess(t("form.sent"));
      await navigate({ to: "/employers" });
    },
    onError: (error: { code?: string }) => setProblem(saveErrorKey(error.code)),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = reviewProblem(employer, draft);
    setProblem(found);
    if (!found) {
      save.mutate();
    }
  };

  return (
    <Card className="p-5">
      <form className="space-y-5" noValidate onSubmit={submit}>
        {employer.slug ? (
          <div>
            <p className={labelClass}>{t("form.employer")}</p>
            <p className="break-words font-semibold text-foreground">
              {employer.name}, {employer.town},{" "}
              {countryName(employer.country, i18n.language)}
            </p>
            {!review && (
              <button
                className="min-h-11 text-primary text-sm underline underline-offset-2"
                onClick={() => setEmployer(NEW_EMPLOYER)}
                type="button"
              >
                {t("form.change")}
              </button>
            )}
          </div>
        ) : (
          <EmployerFields employer={employer} onChange={setEmployer} />
        )}
        {existing ? (
          <output className="block">
            <p className="text-foreground">{t("errors.duplicate")}</p>
            <Button asChild className="mt-2" variant="outline">
              <Link search={{ review: existing.id }} to="/employers/review">
                {t("detail.edit")}
              </Link>
            </Button>
          </output>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <MonthSelect
                help="employer.from"
                id="review-from"
                legend={t("form.from")}
                onChange={(from) => set({ from })}
                value={draft.from}
              />
              <MonthSelect
                help="employer.to"
                id="review-to"
                legend={t("form.to")}
                onChange={(to) => set({ to })}
                value={draft.to}
              />
            </div>
            <div>
              <Label
                className="mb-2 leading-5"
                help="employer.role"
                htmlFor="review-role"
                required
              >
                {t("form.role")}
              </Label>
              <input
                className={fieldClass}
                id="review-role"
                maxLength={80}
                onChange={(e) => set({ role: e.target.value })}
                required
                value={draft.role}
              />
            </div>
            <Choice
              help="employer.pay"
              label={t("ratings.pay")}
              name="pay"
              onChange={(ratingPay) => set({ ratingPay })}
              options={SCORES}
              required
              value={draft.ratingPay}
            />
            <Choice
              help="employer.conditions"
              label={t("ratings.conditions")}
              name="conditions"
              onChange={(ratingConditions) => set({ ratingConditions })}
              options={SCORES}
              required
              value={draft.ratingConditions}
            />
            <Choice
              help="employer.accommodation"
              label={t("ratings.accommodation")}
              name="accommodation"
              onChange={(ratingAccommodation) => set({ ratingAccommodation })}
              options={[
                { value: 0, label: t("form.noAccommodation") },
                ...SCORES,
              ]}
              value={draft.ratingAccommodation}
            />
            <Choice
              help="employer.return"
              label={t("ratings.wouldReturn")}
              name="return"
              onChange={(wouldReturn) => set({ wouldReturn })}
              options={[
                { value: true, label: t("ratings.yes") },
                { value: false, label: t("ratings.no") },
              ]}
              required
              value={draft.wouldReturn}
            />
            <div>
              <Label
                className="mb-2 leading-5"
                help="employer.text"
                htmlFor="review-text"
                required
              >
                {t("form.text")}
              </Label>
              <textarea
                aria-describedby="review-text-hint"
                className={`${fieldClass} h-40 py-2`}
                id="review-text"
                maxLength={TEXT_MAX}
                onChange={(e) => set({ text: e.target.value })}
                required
                value={draft.text}
              />
              <p
                className="text-muted-foreground text-sm"
                id="review-text-hint"
              >
                {t("form.textHint", { min: TEXT_MIN, max: TEXT_MAX })} (
                {draft.text.trim().length}/{TEXT_MAX})
              </p>
            </div>
            <label className="flex min-h-11 items-center gap-3 text-foreground text-sm">
              <input
                checked={draft.showName}
                className="size-5 shrink-0"
                onChange={(e) => set({ showName: e.target.checked })}
                type="checkbox"
              />
              {t("form.showName")}
            </label>
            {review && (
              <p className="text-foreground text-sm">{t("form.editWarning")}</p>
            )}
            {problem && (
              <p className="text-danger" role="alert">
                {t(`errors.${problem}`)}
              </p>
            )}
            <Button
              className="w-full sm:w-auto"
              loading={save.isPending}
              type="submit"
              variant="primary"
            >
              {t("form.submit")}
            </Button>
          </>
        )}
      </form>
    </Card>
  );
}

const ReviewPage: React.FC = () => {
  const { t } = useTranslation("employers");
  const search = useSearch({ from: "/employers/review" });
  const { currentUser, isSessionReady } = useAuth();
  const own = useQuery({
    queryKey: ["employer-own-reviews", currentUser?.id],
    queryFn: () => listOwnReviews(currentUser?.id ?? ""),
    enabled: isSessionReady && Boolean(currentUser),
  });
  const review = own.data?.find((r) =>
    search.review
      ? r.id === search.review
      : Boolean(search.employer) && r.employers?.slug === search.employer
  );
  const lookUp = Boolean(search.employer) && own.isSuccess && !review;
  const picked = useQuery({
    queryKey: ["employer", search.employer],
    queryFn: () => getEmployer(search.employer ?? ""),
    enabled: lookUp,
  });

  const renderForm = () => {
    if ((own.isError && !own.data) || (picked.isError && !picked.data)) {
      return (
        <p className="text-danger" role="alert">
          {t("errors.load")}
        </p>
      );
    }
    if (!own.data || (lookUp && picked.isPending)) {
      return (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      );
    }
    if (search.review && !review) {
      return <p role="alert">{t("errors.notFound")}</p>;
    }
    const found = review?.employers ?? picked.data;
    return (
      <ReviewForm
        initialEmployer={
          found
            ? {
                slug: found.slug,
                name: found.name,
                town: found.town,
                country: found.country_code,
                kind: found.kind,
              }
            : NEW_EMPLOYER
        }
        // A saved review and a new one start from different fields.
        key={review?.id ?? search.employer ?? "new"}
        own={own.data}
        review={review}
      />
    );
  };

  return (
    <PageLayout
      maxWidth="lg"
      title={review ? t("form.editTitle") : t("list.write")}
    >
      <SEOHead description={t("form.guide1")} noIndex title={t("list.write")} />
      <Notice className="mb-4" tone="warning">
        <h2 className="font-semibold">{t("form.guideTitle")}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>{t("form.guide1")}</li>
          <li>{t("form.guide2")}</li>
          <li>{t("form.guide3")}</li>
          <li>{t("form.guide4")}</li>
          <li>{t("form.guide5")}</li>
        </ul>
      </Notice>
      {renderForm()}
    </PageLayout>
  );
};

export default ReviewPage;
