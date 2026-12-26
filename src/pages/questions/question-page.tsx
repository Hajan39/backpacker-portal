import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { Check, ThumbsUp } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PageLayout } from "@/components/common/page-layout";
import { requestAuth } from "@/components/layout/auth-events";
import { Field, fieldClass, SignInNotice } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { ReportButton } from "@/components/trust/report-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  type Answer,
  acceptAnswer,
  deletePost,
  getAnswers,
  getQuestion,
  myPublicLogs,
  type PostKind,
  postProblem,
  type QuestionComment,
  saveAnswer,
  saveComment,
  voteAnswer,
} from "@/services/questions/questions-service";
import { Byline, QuestionFacts } from "./question-parts";

const TEXT = "wrap-anywhere whitespace-pre-line text-foreground";
const SMALL_LINK =
  "inline-flex min-h-11 items-center text-foreground text-sm underline underline-offset-2";

const useRefresh = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["questions"] });
};

function DeleteButton({
  kind,
  id,
  onDone,
}: {
  kind: PostKind;
  id: string;
  onDone?: () => void;
}) {
  const { t } = useTranslation("questions");
  const refresh = useRefresh();
  const [asking, setAsking] = useState(false);
  const remove = useMutation({
    mutationFn: () => deletePost(kind, id),
    onSuccess: async () => {
      onDone?.();
      await refresh();
    },
    onError: (error) => toast.error(t(`problems.${postProblem(error)}`)),
  });
  return (
    <>
      <button
        className={SMALL_LINK}
        onClick={() => setAsking(true)}
        type="button"
      >
        {t("translation:common.delete")}
      </button>
      <ConfirmDialog
        confirmLabel={t("translation:common.delete")}
        description={t("deleteText")}
        onConfirm={() => remove.mutate()}
        onOpenChange={setAsking}
        open={asking}
        title={t("deleteTitle")}
        variant="destructive"
      />
    </>
  );
}

function CommentForm({
  questionId,
  answerId,
  comment,
  onDone,
}: {
  questionId: string;
  answerId: string | null;
  comment?: QuestionComment;
  onDone: () => void;
}) {
  const { t } = useTranslation("questions");
  const refresh = useRefresh();
  const [body, setBody] = useState(comment?.body ?? "");
  const save = useMutation({
    mutationFn: () => saveComment(questionId, answerId, body, comment?.id),
    onSuccess: async () => {
      await refresh();
      onDone();
    },
  });
  return (
    <form
      className="space-y-2"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <Field label={t("comment")}>
        <textarea
          className={fieldClass}
          maxLength={1000}
          minLength={2}
          onChange={(event) => setBody(event.target.value)}
          required
          rows={2}
          value={body}
        />
      </Field>
      {save.isError && (
        <p className="text-danger text-sm" role="alert">
          {t(`problems.${postProblem(save.error)}`)}
        </p>
      )}
      <div className="flex gap-2">
        <Button loading={save.isPending} size="sm" type="submit">
          {t("translation:common.save")}
        </Button>
        <Button onClick={onDone} size="sm" type="button" variant="outline">
          {t("translation:common.cancel")}
        </Button>
      </div>
    </form>
  );
}

function Comments({
  questionId,
  answerId,
  comments,
}: {
  questionId: string;
  answerId: string | null;
  comments: QuestionComment[];
}) {
  const { t } = useTranslation("questions");
  const { currentUser } = useAuth();
  const [writing, setWriting] = useState<string | null>(null);
  const close = () => setWriting(null);
  const own = comments.filter((comment) => comment.answer_id === answerId);
  return (
    <div className="space-y-3 border-border border-l-2 pl-4">
      {own.map((comment) =>
        writing === comment.id ? (
          <CommentForm
            answerId={answerId}
            comment={comment}
            key={comment.id}
            onDone={close}
            questionId={questionId}
          />
        ) : (
          <div data-testid="comment" key={comment.id}>
            <p className={`${TEXT} text-sm`}>{comment.body}</p>
            <Byline post={comment} />
            <div className="flex flex-wrap gap-x-4">
              {comment.mine ? (
                <>
                  <button
                    className={SMALL_LINK}
                    onClick={() => setWriting(comment.id)}
                    type="button"
                  >
                    {t("translation:common.edit")}
                  </button>
                  <DeleteButton id={comment.id} kind="question_comment" />
                </>
              ) : (
                <ReportButton id={comment.id} type="question_comment" />
              )}
            </div>
          </div>
        )
      )}
      {writing === "new" ? (
        <CommentForm
          answerId={answerId}
          onDone={close}
          questionId={questionId}
        />
      ) : (
        currentUser && (
          <button
            className={SMALL_LINK}
            onClick={() => setWriting("new")}
            type="button"
          >
            {t("addComment")}
          </button>
        )
      )}
    </div>
  );
}

function AnswerForm({
  questionId,
  userId,
  answer,
  onDone,
}: {
  questionId: string;
  userId: string;
  answer?: Answer;
  onDone?: () => void;
}) {
  const { t } = useTranslation("questions");
  const refresh = useRefresh();
  const [body, setBody] = useState(answer?.body ?? "");
  const [log, setLog] = useState(answer?.log_id ?? "");
  const { data: logs = [] } = useQuery({
    queryKey: ["questions", "logs", userId],
    queryFn: () => myPublicLogs(userId),
  });
  const save = useMutation({
    mutationFn: () => saveAnswer(questionId, body, log || null, answer?.id),
    onSuccess: async () => {
      await refresh();
      onDone?.();
    },
  });
  return (
    <form
      className="space-y-3"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <Field hint={t("public")} label={t("yourAnswer")}>
        <textarea
          className={fieldClass}
          maxLength={5000}
          minLength={20}
          onChange={(event) => setBody(event.target.value)}
          required
          rows={5}
          value={body}
        />
      </Field>
      {logs.length > 0 && (
        <Field label={t("log")}>
          <NativeSelect
            onChange={(event) => setLog(event.target.value)}
            value={log}
          >
            <option value="">–</option>
            {logs.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      {save.isError && (
        <p className="text-danger text-sm" role="alert">
          {t(`problems.${postProblem(save.error)}`)}
        </p>
      )}
      <div className="flex gap-2">
        <Button loading={save.isPending} type="submit">
          {t(answer ? "translation:common.save" : "answer")}
        </Button>
        {onDone && (
          <Button onClick={onDone} type="button" variant="outline">
            {t("translation:common.cancel")}
          </Button>
        )}
      </div>
    </form>
  );
}

function AnswerCard({
  answer,
  accepted,
  mayAccept,
  comments,
  userId,
}: {
  answer: Answer;
  accepted: boolean;
  mayAccept: boolean;
  comments: QuestionComment[];
  userId?: string;
}) {
  const { t } = useTranslation("questions");
  const refresh = useRefresh();
  const [editing, setEditing] = useState(false);
  const settle = {
    onSuccess: refresh,
    onError: (error: unknown) =>
      toast.error(t(`problems.${postProblem(error)}`)),
  };
  const vote = useMutation({
    mutationFn: () => voteAnswer(answer.id, !answer.voted),
    ...settle,
  });
  const accept = useMutation({
    mutationFn: () =>
      acceptAnswer(answer.question_id, accepted ? null : answer.id),
    ...settle,
  });
  return (
    <Card className="gap-3 p-5" data-testid="answer">
      {accepted && (
        <p className="flex items-center gap-1.5 font-medium text-success">
          <Check aria-hidden className="size-5" />
          {t("accepted")}
        </p>
      )}
      {editing && userId ? (
        <AnswerForm
          answer={answer}
          onDone={() => setEditing(false)}
          questionId={answer.question_id}
          userId={userId}
        />
      ) : (
        <p className={TEXT}>{answer.body}</p>
      )}
      {answer.log_id && (
        <Link
          className={SMALL_LINK}
          params={{ logId: answer.log_id }}
          to="/travel-logs/$logId"
        >
          {t("story", { title: answer.log_title })}
        </Link>
      )}
      <Byline post={answer} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Button
          aria-pressed={answer.voted}
          className="gap-2"
          disabled={answer.mine || vote.isPending}
          onClick={() =>
            userId ? vote.mutate() : requestAuth({ mode: "login" })
          }
          size="sm"
          variant={answer.voted ? "primary" : "outline"}
        >
          <ThumbsUp aria-hidden className="size-4" />
          {t("helpful", { number: answer.helpful })}
        </Button>
        {mayAccept && !answer.mine && (
          <Button
            disabled={accept.isPending}
            onClick={() => accept.mutate()}
            size="sm"
            variant="outline"
          >
            {t(accepted ? "unaccept" : "accept")}
          </Button>
        )}
        {answer.mine ? (
          <>
            <button
              className={SMALL_LINK}
              onClick={() => setEditing(true)}
              type="button"
            >
              {t("translation:common.edit")}
            </button>
            <DeleteButton id={answer.id} kind="answer" />
          </>
        ) : (
          <ReportButton id={answer.id} type="answer" />
        )}
      </div>
      <Comments
        answerId={answer.id}
        comments={comments}
        questionId={answer.question_id}
      />
    </Card>
  );
}

const QuestionPage: React.FC = () => {
  const { id } = useParams({ from: "/questions/$id" });
  const { t } = useTranslation("questions");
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
        {question === null && <p>{t("gone")}</p>}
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
