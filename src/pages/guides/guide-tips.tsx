import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { SignInNotice } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import { AnswerCard, AnswerForm } from "@/pages/questions/answers";
import { getGuideTips } from "@/services/questions/questions-service";

/** What members add to a guide. The editor's text above stays as it is. */
export function GuideTips({ slug, path }: { slug: string; path: string }) {
  const { t } = useTranslation("questions");
  const { currentUser, isSessionReady } = useAuth();
  const me = currentUser?.id;
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["questions", "tips", slug, me],
    queryFn: () => getGuideTips(slug),
    enabled: isSessionReady,
  });
  return (
    <>
      <p>{t("tips.text")}</p>
      {isPending && <p>{t("translation:common.loading")}</p>}
      {isError && (
        <div role="alert">
          <p className="mb-3 text-danger">{t("problems.failed")}</p>
          <Button onClick={() => void refetch()} variant="outline">
            {t("translation:common.retry")}
          </Button>
        </div>
      )}
      {data?.answers.length === 0 && (
        <p className="text-muted-foreground">{t("tips.empty")}</p>
      )}
      {data?.answers.map((tip) => (
        <AnswerCard
          answer={tip}
          comments={data.comments}
          key={tip.id}
          label={t("tips.yours")}
          userId={me}
        />
      ))}
      {data && me && !data.answers.some(({ mine }) => mine) && (
        <Card className="p-5">
          <AnswerForm
            label={t("tips.yours")}
            questionId={data.id}
            send={t("tips.send")}
            userId={me}
          />
        </Card>
      )}
      {data && !me && (
        <SignInNotice
          button={t("translation:auth.signIn")}
          next={path}
          text={t("tips.signIn")}
        />
      )}
    </>
  );
}
