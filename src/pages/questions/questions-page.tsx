import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { MessageCircleQuestion } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CardArrow,
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { EmptyState } from "@/components/common/empty-state";
import { FilterInput } from "@/components/common/filter-input";
import { FilterSelect } from "@/components/common/filter-select";
import { LoadFailed } from "@/components/common/load-failed";
import { PageLayout } from "@/components/common/page-layout";
import { requestAuth } from "@/components/layout/auth-events";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCountries } from "@/hooks/use-location-data";
import { cn } from "@/lib/utils";
import {
  listQuestions,
  PAGE_SIZE,
  type QuestionFilters,
  type QuestionSort,
  SORTS,
} from "@/services/questions/questions-service";
import { countryName } from "@/utils/job-format";
import { QuestionFacts } from "./question-parts";

export type QuestionsSearch = QuestionFilters & { page?: number };

const QuestionsPage: React.FC = () => {
  const { t, i18n } = useTranslation(["questions", "start"]);
  const language = i18n.resolvedLanguage ?? "en";
  const { currentUser } = useAuth();
  const search: QuestionsSearch = useSearch({ from: "/questions/" });
  const navigate = useNavigate({ from: "/questions/" });
  const { countries } = useCountries();
  const [text, setText] = useState(search.q ?? "");
  const wanted = { ...search, q: useDebouncedValue(search.q, 300) };
  const page = search.page ?? 1;
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["questions", wanted, language, currentUser?.id],
    queryFn: () => listQuestions(wanted, page, language),
    placeholderData: (previous) => previous,
  });

  const change = (patch: QuestionsSearch) =>
    navigate({
      search: (previous: QuestionsSearch) => ({
        ...previous,
        page: undefined,
        ...patch,
      }),
      replace: true,
    });
  const changeText = (typed: string) => {
    setText(typed);
    // At once: a later change would take the visitor back from a question.
    void change({ q: typed.trim() || undefined });
  };

  const ask = () => {
    if (currentUser) {
      void navigate({ to: "/questions/ask" });
    } else {
      requestAuth({ mode: "login", next: "/questions/ask" });
    }
  };
  const filtered = Boolean(search.q || search.country || search.sort);
  const pages = Math.ceil((data?.total ?? 0) / PAGE_SIZE);

  return (
    <PageLayout
      action={
        // The empty page has the same button in the middle.
        data?.questions.length !== 0 && (
          <Button onClick={ask}>{t("ask")}</Button>
        )
      }
      title={t("title")}
      useHeroMode={true}
    >
      <SEOHead
        description={t("intro")}
        noIndex={filtered || page > 1}
        title={t("title")}
      />
      <div className="mb-6 grid grid-cols-2 items-end gap-3 lg:grid-cols-3 max-sm:[&>*:first-child]:col-span-2">
        <FilterInput
          id="question-search"
          label={t("search")}
          onChange={changeText}
          value={text}
        />
        <FilterSelect
          id="question-country"
          label={t("country")}
          onChange={(country) => change({ country: country || undefined })}
          options={Object.keys(countries ?? {})
            .map((code) => ({
              value: code,
              label: countryName(code, language),
            }))
            .sort((a, b) => a.label.localeCompare(b.label, language))}
          value={search.country ?? ""}
        />
        <div>
          <label
            className="mb-1 block font-medium text-foreground text-sm"
            htmlFor="question-sort"
          >
            {t("sort")}
          </label>
          <NativeSelect
            id="question-sort"
            onChange={(event) =>
              change({
                sort:
                  event.target.value === "newest"
                    ? undefined
                    : (event.target.value as QuestionSort),
              })
            }
            value={search.sort ?? "newest"}
          >
            {SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {t(`sorts.${sort}`)}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {isPending && <p>{t("translation:common.loading")}</p>}
      {isError && (
        <LoadFailed
          onRetry={() => void refetch()}
          text={t("problems.failed")}
        />
      )}
      {data?.questions.length === 0 && (
        <EmptyState
          action={{ label: t("ask"), onClick: ask }}
          icon={MessageCircleQuestion}
          title={t("empty")}
        />
      )}
      {data?.questions.length === 0 && (
        <p className="text-center">
          <a
            className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
            href="/guides"
          >
            {t("start:guides")}
          </a>
        </p>
      )}
      <ul className="space-y-3">
        {data?.questions.map((question) => (
          <li key={question.id}>
            <Card
              className={cn("gap-2 p-4 sm:p-5", clickableCardClass)}
              data-testid="question"
            >
              <div className="flex items-start justify-between gap-2">
                <h2
                  className="wrap-anywhere font-semibold text-lg"
                  lang={question.language}
                >
                  <Link
                    className={cn("text-foreground", cardLinkClass)}
                    params={{ id: question.id }}
                    to="/questions/$id"
                  >
                    {question.title}
                  </Link>
                </h2>
                <CardArrow />
              </div>
              <QuestionFacts question={question} />
              <p className="font-medium text-foreground text-sm">
                {t("answers", { count: question.answer_count })}
                {question.accepted_answer_id && ` · ${t("solved")}`}
              </p>
            </Card>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav
          aria-label={t("pages")}
          className="mt-6 flex items-center justify-center gap-4"
        >
          <Button
            disabled={page <= 1}
            onClick={() => change({ page: page > 2 ? page - 1 : undefined })}
            variant="outline"
          >
            {t("previous")}
          </Button>
          <span>
            {page} / {pages}
          </span>
          <Button
            disabled={page >= pages}
            onClick={() => change({ page: page + 1 })}
            variant="outline"
          >
            {t("next")}
          </Button>
        </nav>
      )}
    </PageLayout>
  );
};

export default QuestionsPage;
