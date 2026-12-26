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
  compact = false,
}: {
  memberId: string;
  name: string;
  /** Only the icon on a phone. */
  compact?: boolean;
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
        className={compact ? "max-sm:size-11 max-sm:px-0" : undefined}
        disabled={change.isPending}
        onClick={() => (isBlocked ? change.mutate(false) : setAsking(true))}
        size="sm"
        type="button"
        variant={compact ? "ghost" : "outline"}
      >
        <Ban
          aria-hidden
          className={compact ? "size-5 sm:mr-2 sm:size-4" : "mr-2 size-4"}
        />
        <span className={compact ? "max-sm:sr-only" : undefined}>
          {isBlocked ? t("blocking.unblock") : t("blocking.block")}
        </span>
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
