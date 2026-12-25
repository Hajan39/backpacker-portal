import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Toggle } from "@/components/ui/toggle";
import { setShowsDeals, showsDeals } from "@/services/trust/trust-service";

/** Off until the member switches it on. Saved at once. */
export function ShowDealsToggle({ userId }: { userId: string }) {
  const { t } = useTranslation("trust");
  const queryClient = useQueryClient();
  const queryKey = ["shows-deals", userId];
  const { data = false, isPending } = useQuery({
    queryKey,
    queryFn: () => showsDeals(userId),
  });
  const change = useMutation({
    mutationFn: (shown: boolean) => setShowsDeals(userId, shown),
    onSuccess: (_, shown) => {
      queryClient.setQueryData(queryKey, shown);
      return queryClient.invalidateQueries({
        queryKey: ["member-trust", userId],
      });
    },
    onError: () => toast.error(t("settings.failed")),
  });
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <h3 className="font-medium text-foreground">{t("settings.deals")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings.dealsNote")}
        </p>
      </div>
      <Toggle
        checked={change.isPending ? change.variables : data}
        disabled={isPending || change.isPending}
        label={t("settings.deals")}
        onChange={() => change.mutate(!data)}
      />
    </div>
  );
}
