import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, ThumbsUp } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Notice } from "@/components/common/notice";
import { requestAuth } from "@/components/layout/auth-events";
import { Field } from "@/components/meet/meet-ui";
import { ReportButton } from "@/components/trust/report-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  type Answer,
  acceptAnswer,
  deletePost,
  myPublicLogs,
  type PostKind,
  postProblem,
  type QuestionComment,
  saveAnswer,
  saveComment,
  voteAnswer,
} from "@/services/questions/questions-service";
import { Byline } from "./question-parts";

export const TEXT = "wrap-anywhere whitespace-pre-line text-foreground";
export const SMALL_LINK =
  "inline-flex min-h-11 items-center text-foreground text-sm underline underline-offset-2";

const useRefresh = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["questions"] });
};

export function DeleteButton({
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
      <Button
        className="px-0 text-foreground text-sm underline"
        onClick={() => setAsking(true)}
        type="button"
        variant="link"
      >
        {t("translation:common.delete")}
      </Button>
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
      <Field help="question.comment" label={t("comment")}>
        <Textarea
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

export function Comments({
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
  if (own.length === 0 && !currentUser) {
    return null;
  }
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
                  <Button
                    className="px-0 text-foreground text-sm underline"
                    onClick={() => setWriting(comment.id)}
                    type="button"
                    variant="link"
                  >
                    {t("translation:common.edit")}
                  </Button>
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
          <Button
            className="px-0 text-foreground text-sm underline"
            onClick={() => setWriting("new")}
            type="button"
            variant="link"
          >
            {t("addComment")}
          </Button>
        )
      )}
    </div>
  );
}

export function AnswerForm({
  questionId,
  userId,
  answer,
  label,
  hint,
  send,
  onDone,
}: {
  questionId: string;
  userId: string;
  answer?: Answer;
  label?: string;
  hint?: string;
  send?: string;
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
      <Field help="question.answer" label={label ?? t("yourAnswer")}>
        <Textarea
          maxLength={5000}
          minLength={20}
          onChange={(event) => setBody(event.target.value)}
          required
          rows={5}
          value={body}
        />
      </Field>
      <p className="text-muted-foreground text-sm">{hint ?? t("public")}</p>
      {logs.length > 0 && (
        <Field help="question.log" label={t("log")}>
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
          {answer ? t("translation:common.save") : (send ?? t("answer"))}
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

export function AnswerCard({
  answer,
  accepted,
  mayAccept,
  comments,
  userId,
  label,
}: {
  answer: Answer;
  accepted?: boolean;
  mayAccept?: boolean;
  comments: QuestionComment[];
  userId?: string;
  label?: string;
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
      {answer.waiting && <Notice tone="warning">{t("tips.waiting")}</Notice>}
      {editing && userId ? (
        <AnswerForm
          answer={answer}
          label={label}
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
            <Button
              className="px-0 text-foreground text-sm underline"
              onClick={() => setEditing(true)}
              type="button"
              variant="link"
            >
              {t("translation:common.edit")}
            </Button>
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
