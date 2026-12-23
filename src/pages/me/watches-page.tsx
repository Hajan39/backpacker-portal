import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { FilterInput } from "@/components/common/filter-input";
import { FilterSelect } from "@/components/common/filter-select";
import { PageLayout } from "@/components/common/page-layout";
import { CurrencySelect } from "@/components/forms/currency-select";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  MAX_WATCHES,
  toWatchCriteria,
  type WatchCriteria,
} from "@/services/watches/watch-criteria";
import {
  categoryKey,
  useDescribeWatch,
} from "@/services/watches/watch-summary";
import {
  createWatch,
  deleteWatch,
  type ListingWatch,
  listWatches,
  type WatchError,
} from "@/services/watches/watches-service";
import { LISTING_CATEGORIES } from "@/types/listings";

const EMPTY = {
  search: "",
  category: "",
  maxPrice: "",
  currency: "CZK",
  place: "",
};

function WatchForm({ ownerId, full }: { ownerId: string; full: boolean }) {
  const { t } = useTranslation(["watches", "translation"]);
  const queryClient = useQueryClient();
  const [values, setValues] = useState(EMPTY);
  const [nothing, setNothing] = useState(false);
  const create = useMutation({
    mutationFn: (criteria: WatchCriteria) => createWatch(ownerId, criteria),
    onSuccess: () => {
      setValues(EMPTY);
      return queryClient.invalidateQueries({ queryKey: ["listing-watches"] });
    },
  });
  const set = (name: keyof typeof EMPTY) => (value: string) => {
    setNothing(false);
    create.reset();
    setValues((previous) => ({ ...previous, [name]: value }));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const criteria = toWatchCriteria({
      ...values,
      maxPrice: Number(values.maxPrice),
    });
    if (criteria) {
      create.mutate(criteria);
    } else {
      setNothing(true);
    }
  };
  const failure = create.error
    ? ((create.error as WatchError).reason ?? "failed")
    : null;

  return (
    <Card>
      <CardContent className="pt-6">
        <form className="space-y-4" noValidate onSubmit={submit}>
          <h2 className="font-semibold text-lg text-slate-900">
            {t("watches:form.title")}
          </h2>
          <p className="text-slate-600 text-sm">{t("watches:form.hint")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FilterInput
              id="watch-search"
              label={t("watches:form.search")}
              onChange={set("search")}
              value={values.search}
            />
            <FilterSelect
              id="watch-category"
              label={t("watches:form.category")}
              onChange={set("category")}
              options={Object.values(LISTING_CATEGORIES).map((value) => ({
                value,
                label: t(categoryKey(value)),
              }))}
              value={values.category}
            />
            <FilterInput
              id="watch-price"
              label={t("watches:form.maxPrice")}
              onChange={set("maxPrice")}
              type="number"
              value={values.maxPrice}
            />
            <CurrencySelect
              className="min-w-0 [&_button]:min-h-11"
              label={t("watches:form.currency")}
              onChange={set("currency")}
              value={values.currency as "CZK"}
            />
            <FilterInput
              className="sm:col-span-2"
              id="watch-place"
              label={t("watches:form.place")}
              onChange={set("place")}
              value={values.place}
            />
          </div>
          <p className="text-slate-600 text-sm">
            {t("watches:form.currencyNote")}
          </p>
          <div aria-live="polite" className="text-red-700 text-sm">
            {nothing && <p>{t("watches:error.empty")}</p>}
            {failure && <p>{t(`watches:error.${failure}`)}</p>}
            {full && !failure && <p>{t("watches:error.limit")}</p>}
          </div>
          <Button disabled={full} loading={create.isPending} type="submit">
            {t("watches:form.submit")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

const WatchesPage: React.FC = () => {
  const { t, i18n } = useTranslation(["watches", "translation"]);
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const describe = useDescribeWatch();
  const [deleting, setDeleting] = useState<ListingWatch | null>(null);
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

  let list: React.ReactNode;
  if (isError) {
    list = (
      <div className="py-8 text-center" role="alert">
        <p className="mb-4 text-slate-700">{t("watches:error.load")}</p>
        <Button onClick={() => refetch()} variant="outline">
          {t("translation:common.retry")}
        </Button>
      </div>
    );
  } else if (!watches) {
    list = (
      <output className="block py-8 text-center text-slate-600">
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
        {watches.map((watch) => (
          <li
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"
            key={watch.id}
          >
            <div className="min-w-0 flex-1 break-words">
              <p className="font-medium text-slate-900">{describe(watch)}</p>
              <p className="text-slate-600 text-sm">
                {watch.last_used_at
                  ? t("watches:list.lastFound", {
                      date: new Date(watch.last_used_at).toLocaleDateString(
                        i18n.language
                      ),
                    })
                  : t("watches:list.nothingYet")}
              </p>
            </div>
            <Button
              aria-label={t("watches:list.delete", { what: describe(watch) })}
              className="shrink-0"
              onClick={() => setDeleting(watch)}
              size="icon"
              variant="destructive"
            >
              <Trash2 aria-hidden className="size-4" />
            </Button>
          </li>
        ))}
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
          <WatchForm
            full={(watches?.length ?? 0) >= MAX_WATCHES}
            ownerId={ownerId}
          />
        )}
        {list}
      </div>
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
