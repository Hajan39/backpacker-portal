import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { SignInNotice } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { ReportButton } from "@/components/trust/report-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  getAnswers,
  getGuideOfTips,
  getQuestion,
} from "@/services/questions/questions-service";
import { guidePath } from "../../../api/_guides";
import {
  AnswerCard,
  AnswerForm,
  Comments,
  DeleteButton,
  SMALL_LINK,
  TEXT,
} from "./answers";
import { QuestionFacts } from "./question-parts";

const QuestionPage: React.FC = () => {
  const { id } = useParams({ from: "/questions/$id" });
  const { t, i18n } = useTranslation("questions");
  const { currentUser, isSessionReady } = useAuth();
  const navigate = useNavigate();
  const me = currentUser?.id;
  const {
    data: question,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["questions", "one", id, me],
    queryFn: () => getQuestion(id),
    enabled: isSessionReady,
  });
  const { data: rest } = useQuery({
    queryKey: ["questions", "answers", id, me],
    queryFn: () => getAnswers(id),
    enabled: Boolean(question),
  });

  const { data: guide } = useQuery({
    queryKey: ["questions", "guide", id],
    queryFn: () => getGuideOfTips(id),
    enabled: question === null,
  });

  if (guide) {
    // A report or a notification about a tip leads here.
    return (
      <Navigate
        hash="tips"
        replace
        to={guidePath(i18n.resolvedLanguage ?? "en", guide)}
      />
    );
  }
  if (!question) {
    return (
      <PageLayout maxWidth="lg" title={t("title")}>
        <SEOHead description={t("intro")} noIndex title={t("title")} />
        {isPending && <p>{t("translation:common.loading")}</p>}
        {isError && (
          <div role="alert">
            <p className="mb-3 text-danger">{t("problems.failed")}</p>
            <Button onClick={() => void refetch()} variant="outline">
              {t("translation:common.retry")}
            </Button>
          </div>
        )}
        {guide === null && <p>{t("gone")}</p>}
      </PageLayout>
    );
  }
  const accepted = question.accepted_answer_id;
  const answers = [...(rest?.answers ?? [])].sort(
    (a, b) => Number(b.id === accepted) - Number(a.id === accepted)
  );
  const comments = rest?.comments ?? [];
  return (
    <PageLayout maxWidth="lg" title={question.title}>
      <SEOHead
        description={(question.body ?? question.title).slice(0, 160)}
        // One question alone helps nobody who comes from a search engine.
        noIndex={question.answer_count === 0}
        title={question.title}
      />
      <div className="space-y-6">
        <Card className="gap-3 p-5">
          {question.body && (
            <p className={TEXT} lang={question.language}>
              {question.body}
            </p>
          )}
          <QuestionFacts question={question} />
          <div className="flex flex-wrap gap-x-4">
            {question.mine ? (
              <>
                <Link
                  className={SMALL_LINK}
                  search={{ edit: question.id }}
                  to="/questions/ask"
                >
                  {t("translation:common.edit")}
                </Link>
                <DeleteButton
                  id={question.id}
                  kind="question"
                  onDone={() => void navigate({ to: "/questions" })}
                />
              </>
            ) : (
              <ReportButton id={question.id} type="question" />
            )}
          </div>
          <Comments answerId={null} comments={comments} questionId={id} />
        </Card>
        <h2 className="font-semibold text-foreground text-xl">
          {t("answers", { count: question.answer_count })}
        </h2>
        {answers.map((answer) => (
          <AnswerCard
            accepted={answer.id === accepted}
            answer={answer}
            comments={comments}
            key={answer.id}
            mayAccept={question.mine}
            userId={me}
          />
        ))}
        {me && rest && !answers.some(({ mine }) => mine) && (
          <Card className="p-5">
            <AnswerForm questionId={id} userId={me} />
          </Card>
        )}
        {isSessionReady && !me && (
          <SignInNotice
            button={t("translation:auth.signIn")}
            next={`/questions/${id}`}
            text={t("signIn")}
          />
        )}
        <Link className={SMALL_LINK} to="/questions">
          {t("all")}
        </Link>
      </div>
    </PageLayout>
  );
};

export default QuestionPage;
