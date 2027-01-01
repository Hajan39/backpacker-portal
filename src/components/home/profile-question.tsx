import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
import { Button } from "@/components/ui/button";
import { useUser } from "@/contexts/user/user-context";

/** Asks a new member once whether the profile is public. Until then it is hidden. */
export function ProfileQuestion() {
  const { t } = useTranslation("dashboard");
  const { profile, updateProfile } = useUser();
  const answer = useMutation({
    mutationFn: (shown: boolean) =>
      updateProfile({ is_visible_in_community: shown }),
  });
  if (!profile || profile.is_visible_in_community !== null) {
    return null;
  }
  return (
    <Notice
      aria-labelledby="profile-question"
      className="mb-6"
      data-testid="profile-question"
    >
      <h2 className="font-semibold text-base" id="profile-question">
        {t("profile.question")}
      </h2>
      <p className="max-w-prose">{t("profile.explain")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          disabled={answer.isPending}
          onClick={() => answer.mutate(true)}
          variant="outline"
        >
          {t("profile.show")}
        </Button>
        <Button
          disabled={answer.isPending}
          onClick={() => answer.mutate(false)}
          variant="outline"
        >
          {t("profile.hide")}
        </Button>
      </div>
      {answer.isError && (
        <Notice className="mt-2" role="alert" tone="danger">
          {t("common.tryAgain", { ns: "translation" })}
        </Notice>
      )}
    </Notice>
  );
}
