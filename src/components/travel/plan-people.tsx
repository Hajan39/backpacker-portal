import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PlanParticipants } from "@/components/travel/plan-participants";
import { NativeSelect } from "@/components/ui/native-select";
import {
  type MemberRole,
  planMembers,
  setPlanMember,
  tripProblem,
} from "@/services/travel/trip-service";

/** Who is on the plan and what they may do; the owner changes both. */
export function PlanPeople({
  planId,
  isOwner,
  actions,
}: {
  planId: string;
  isOwner: boolean;
  actions: (id: string) => ReactNode;
}) {
  const { t } = useTranslation("trips");
  const queryClient = useQueryClient();
  const { data: members = [] } = useQuery({
    queryKey: ["trip", planId, "members"],
    queryFn: () => planMembers(planId),
  });
  const change = useMutation({
    mutationFn: ({ id, role }: { id: string; role: MemberRole | null }) =>
      setPlanMember(planId, id, role),
    onError: (error) => toast.error(t(tripProblem(error))),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["trip", planId] }),
  });
  const ids = members.map(({ user_id }) => user_id);
  const roleOf = (id: string) =>
    members.find(({ user_id }) => user_id === id)?.role as
      | MemberRole
      | undefined;

  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-sm">{t("roleHint")}</p>
      <PlanParticipants
        actions={(id) => (
          <>
            {isOwner ? (
              <NativeSelect
                aria-label={t("role")}
                className="w-auto shrink-0"
                disabled={change.isPending}
                onChange={(event) =>
                  change.mutate({ id, role: event.target.value as MemberRole })
                }
                value={roleOf(id)}
              >
                <option value="viewer">{t("viewer")}</option>
                <option value="editor">{t("editor")}</option>
              </NativeSelect>
            ) : (
              <span className="text-foreground">
                {t(roleOf(id) ?? "viewer")}
              </span>
            )}
            {actions(id)}
          </>
        )}
        ids={ids}
        onChange={
          isOwner
            ? (next) => {
                const added = next.find((id) => !ids.includes(id));
                const removed = ids.find((id) => !next.includes(id));
                const id = added ?? removed;
                if (id) {
                  change.mutate({ id, role: added ? "viewer" : null });
                }
              }
            : undefined
        }
      />
    </div>
  );
}
