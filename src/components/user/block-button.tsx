import { useAuth } from "@contexts/auth/auth-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ban } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useBlockedMembers } from "@/hooks/use-blocked-members";
import { setBlocked } from "@/services/user/blocking-service";

/** Stops or allows contact with a member, in both directions. */
export function BlockButton({
  memberId,
  name,
}: {
  memberId: string;
  name: string;
}) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const isBlocked = useBlockedMembers().some(({ id }) => id === memberId);
  const change = useMutation({
    mutationFn: (blocked: boolean) =>
      setBlocked(currentUser?.id ?? "", memberId, blocked),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["blocked-members"] }),
    onError: () => toast.error(t("common.error", "Something went wrong")),
  });

  if (!currentUser || currentUser.id === memberId) {
    return null;
  }
  return (
    <>
      <Button
        disabled={change.isPending}
        onClick={() => (isBlocked ? change.mutate(false) : setAsking(true))}
        size="sm"
        type="button"
        variant="outline"
      >
        <Ban aria-hidden className="mr-2 size-4" />
        {isBlocked ? t("blocking.unblock") : t("blocking.block")}
      </Button>
      <ConfirmDialog
        confirmLabel={t("blocking.block")}
        description={t("blocking.confirm")}
        onConfirm={() => change.mutate(true)}
        onOpenChange={setAsking}
        open={asking}
        title={t("blocking.title", { name })}
        variant="destructive"
      />
    </>
  );
}
