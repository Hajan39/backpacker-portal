import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
import { useAppForm } from "@/components/forms/form-context";
import { Button } from "@/components/ui/button";
import { useUser } from "@/contexts/user/user-context";
import type { UserProfile } from "@/types/user";
import { sanitizeText } from "@/utils/sanitization";

/** Asks a new member once whether the profile is public. Until then it is hidden. */
export function ProfileQuestion() {
  const { profile } = useUser();
  if (!profile || profile.is_visible_in_community !== null) {
    return null;
  }
  return <Question profile={profile} />;
}

function Question({ profile }: { profile: UserProfile }) {
  const { t } = useTranslation(["dashboard", "translation"]);
  const { updateProfile } = useUser();
  const [nameless, setNameless] = useState(false);
  const form = useAppForm({
    defaultValues: { displayName: profile.display_name ?? "" },
  });
  const answer = useMutation({
    mutationFn: ({ shown, name }: { shown: boolean; name: string }) =>
      updateProfile({
        ...(name && { display_name: name }),
        is_visible_in_community: shown,
      }),
  });
  const send = (shown: boolean) => {
    const name = sanitizeText(form.state.values.displayName, {
      maxLength: 100,
    });
    // Nobody could tell whose a public profile without a name is.
    setNameless(shown && !name);
    if (name || !shown) {
      answer.mutate({ shown, name });
    }
  };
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
      <p className="max-w-prose">{t("profile.rides")}</p>
      <div className="mt-3 max-w-sm">
        <form.AppField name="displayName">
          {(field) => (
            <field.TextField
              autoComplete="nickname"
              error={nameless ? t("translation:steps.required") : undefined}
              help="profile.displayName"
              label={t("translation:profile.displayName")}
              maxLength={100}
              name="displayName"
            />
          )}
        </form.AppField>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          disabled={answer.isPending}
          onClick={() => send(true)}
          variant="outline"
        >
          {t("profile.show")}
        </Button>
        <Button
          disabled={answer.isPending}
          onClick={() => send(false)}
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
