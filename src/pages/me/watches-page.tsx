import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WatchForm } from "@/components/watches/watch-form";
import { useAuth } from "@/contexts/auth/auth-context";
import { MAX_WATCHES } from "@/services/watches/watch-criteria";
import { useDescribeWatch } from "@/services/watches/watch-summary";
import {
  deleteWatch,
  type ListingWatch,
  listWatches,
  pauseWatch,
} from "@/services/watches/watches-service";

const WatchesPage: React.FC = () => {
  const { t, i18n } = useTranslation(["watches", "translation"]);
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const describe = useDescribeWatch();
  const [deleting, setDeleting] = useState<ListingWatch | null>(null);
  const [changing, setChanging] = useState<ListingWatch | null>(null);
  const ownerId = currentUser?.id ?? "";
  const {
    data: watches,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["listing-watches", ownerId],
    queryFn: () => listWatches(ownerId),
    enabled: Boolean(ownerId),
  });
  const remove = useMutation({
    mutationFn: deleteWatch,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["listing-watches"] }),
    onError: () => toast.error(t("watches:error.delete")),
  });
  const pause = useMutation({
    mutationFn: (watch: ListingWatch) => pauseWatch(watch.id, !watch.paused_at),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["listing-watches"] }),
    onError: () => toast.error(t("watches:error.save")),
  });
  const found = (watch: ListingWatch) => {
    if (watch.paused_at) {
      return t("watches:list.paused");
    }
    return watch.last_used_at
      ? t("watches:list.lastFound", {
          date: new Date(watch.last_used_at).toLocaleDateString(i18n.language),
        })
      : t("watches:list.nothingYet");
  };

  let list: React.ReactNode;
  if (isError) {
    list = (
      <div className="py-8 text-center" role="alert">
        <p className="mb-4 text-foreground">{t("watches:error.load")}</p>
        <Button onClick={() => refetch()} variant="outline">
          {t("translation:common.retry")}
        </Button>
      </div>
    );
  } else if (!watches) {
    list = (
      <output className="block py-8 text-center text-muted-foreground">
        {t("translation:common.loading")}
      </output>
    );
  } else if (watches.length === 0) {
    list = (
      <EmptyState
        description={t("watches:empty.text")}
        icon={Bell}
        title={t("watches:empty.title")}
      />
    );
  } else {
    list = (
      <ul className="space-y-3">
        {watches.map((watch) => {
          const what = describe(watch);
          return (
            <li
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center"
              data-testid="watch"
              key={watch.id}
            >
              <div className="min-w-0 flex-1 break-words">
                <p className="font-medium text-foreground">
                  {watch.name ?? what}
                </p>
                <p className="text-muted-foreground text-sm">
                  {t(`watches:kinds.${watch.kind}`)}
                  {watch.name !== null && watch.name !== what && ` · ${what}`}
                </p>
                <p className="text-muted-foreground text-sm">{found(watch)}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  aria-label={t(
                    watch.paused_at
                      ? "watches:list.resume"
                      : "watches:list.pause",
                    { what }
                  )}
                  disabled={pause.isPending}
                  onClick={() => pause.mutate(watch)}
                  size="icon"
                  variant="outline"
                >
                  {watch.paused_at ? (
                    <Play aria-hidden className="size-4" />
                  ) : (
                    <Pause aria-hidden className="size-4" />
                  )}
                </Button>
                <Button
                  aria-label={t("watches:list.edit", { what })}
                  onClick={() => setChanging(watch)}
                  size="icon"
                  variant="outline"
                >
                  <Pencil aria-hidden className="size-4" />
                </Button>
                <Button
                  aria-label={t("watches:list.delete", { what })}
                  onClick={() => setDeleting(watch)}
                  size="icon"
                  variant="destructive"
                >
                  <Trash2 aria-hidden className="size-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <PageLayout
      description={t("watches:subtitle")}
      maxWidth="lg"
      title={t("watches:title")}
    >
      <SEOHead
        description={t("watches:subtitle")}
        noIndex={true}
        title={t("watches:title")}
      />
      <div className="space-y-6">
        {ownerId && (
          <Card>
            <CardContent className="space-y-2 pt-6">
              <h2 className="font-semibold text-foreground text-lg">
                {t("watches:form.title")}
              </h2>
              <WatchForm
                full={(watches?.length ?? 0) >= MAX_WATCHES}
                ownerId={ownerId}
              />
            </CardContent>
          </Card>
        )}
        {list}
      </div>
      <Dialog
        onOpenChange={(open) => !open && setChanging(null)}
        open={changing !== null}
      >
        <DialogContent
          aria-describedby={undefined}
          className="max-h-[90dvh] overflow-y-auto"
        >
          <DialogHeader>
            <DialogTitle>{t("watches:editTitle")}</DialogTitle>
          </DialogHeader>
          {changing && (
            <WatchForm
              onSaved={() => setChanging(null)}
              ownerId={ownerId}
              watch={changing}
            />
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        confirmLabel={t("translation:common.delete")}
        description={deleting ? describe(deleting) : undefined}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onOpenChange={(open) => !open && setDeleting(null)}
        open={deleting !== null}
        title={t("watches:confirm")}
        variant="destructive"
      />
    </PageLayout>
  );
};

export default WatchesPage;
