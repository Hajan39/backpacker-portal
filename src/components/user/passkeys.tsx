import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  addPasskey,
  canUsePasskeys,
  isAlreadyHere,
  isCancelled,
  listPasskeys,
  type Passkey,
  passkeysOn,
  removePasskey,
} from "@/services/auth/passkey-service";
import { formatDate } from "@/utils/format-date";

/** Signing in without a password: what is saved, one more, one less. */
export function Passkeys({ userId }: { userId: string }) {
  const { t } = useTranslation("passkeys");
  const queryClient = useQueryClient();
  const queryKey = ["passkeys", userId];
  const query = useQuery({
    queryKey,
    queryFn: listPasskeys,
    enabled: passkeysOn,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const add = useMutation({ mutationFn: addPasskey, onSuccess: refresh });
  const remove = useMutation({
    mutationFn: removePasskey,
    onSuccess: refresh,
  });
  const [leaving, setLeaving] = useState<Passkey | null>(null);
  const nameOf = (passkey: Passkey) => passkey.name ?? t("unnamed");

  if (!passkeysOn) {
    return null;
  }
  const failed = add.error && !isCancelled(add.error);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{t("title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-muted-foreground text-sm">{t("text")}</p>
        {query.isPending && <LoadingSpinner />}
        {query.isError && <LoadFailed onRetry={() => query.refetch()} />}
        {query.data && query.data.length > 0 && (
          <ul className="divide-y divide-border">
            {query.data.map((passkey) => (
              <li
                className="flex items-center justify-between gap-3 py-2"
                key={passkey.id}
              >
                <span className="wrap-anywhere min-w-0">
                  {nameOf(passkey)}
                  <span className="block text-muted-foreground text-sm">
                    {t("added", { date: formatDate(passkey.created) })}
                  </span>
                </span>
                <Button
                  aria-label={t("removeOne", { name: nameOf(passkey) })}
                  disabled={remove.isPending}
                  onClick={() => setLeaving(passkey)}
                  type="button"
                  variant="outline"
                >
                  {t("remove")}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {canUsePasskeys() ? (
          <Button
            loading={add.isPending}
            onClick={() => add.mutate()}
            type="button"
            variant="outline"
          >
            {t("add")}
          </Button>
        ) : (
          <p className="text-sm">{t("unsupported")}</p>
        )}
        {(failed || remove.isError) && (
          <p className="text-danger text-sm" role="alert">
            {t(isAlreadyHere(add.error) ? "already" : "failed")}
          </p>
        )}
      </CardContent>
      <ConfirmDialog
        confirmLabel={t("remove")}
        description={t("removeText")}
        onConfirm={() => leaving && remove.mutate(leaving.id)}
        onOpenChange={(open) => !open && setLeaving(null)}
        open={leaving !== null}
        title={leaving ? t("removeOne", { name: nameOf(leaving) }) : ""}
        variant="destructive"
      />
    </Card>
  );
}
