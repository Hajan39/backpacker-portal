import { useAuth } from "@contexts/auth/auth-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { ConfirmDialog } from "@ui/confirm-dialog";
import { MapPin } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import {
  Field,
  fieldClass,
  MessageButton,
  SafetyNote,
  SignInNotice,
} from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { ReportButton } from "@/components/trust/report-button";
import { NativeSelect } from "@/components/ui/native-select";
import { MemberAvatar } from "@/components/user/member-avatar";
import {
  deleteStay,
  isHiddenFromCommunity,
  myStays,
  peopleNearby,
  type Stay,
  saveStay,
} from "@/services/nearby/nearby-service";
import { countryName, countryOptions } from "@/utils/country-names";
import { dbErrorKey } from "@/utils/db-error";
import { addMonths, earliestToday, formatDay } from "@/utils/local-date";

const ERRORS = ["stay_past", "stay_limit", "stay_rate"] as const;
const MAX_CURRENT = 5;

function StayForm({
  userId,
  stay,
  onDone,
}: {
  userId: string;
  stay?: Stay;
  onDone: () => void;
}) {
  const { t, i18n } = useTranslation("nearby");
  const queryClient = useQueryClient();
  const [from, setFrom] = useState(stay?.from_date ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    setSaving(true);
    setError(undefined);
    try {
      await saveStay(
        userId,
        {
          town: text("town"),
          country_code: text("country"),
          from_date: text("from"),
          to_date: text("to"),
          note: text("note") || null,
        },
        stay?.id
      );
      await queryClient.invalidateQueries({ queryKey: ["nearby"] });
      onDone();
    } catch (e) {
      setError(t(`errors.${dbErrorKey(e, ERRORS)}`));
      setSaving(false);
    }
  };

  const today = earliestToday();
  return (
    <form
      className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-6"
      onSubmit={(event) => void submit(event)}
    >
      <Field label={t("town")}>
        <input
          className={fieldClass}
          defaultValue={stay?.town}
          maxLength={80}
          minLength={2}
          name="town"
          required
        />
      </Field>
      <Field label={t("country")}>
        <NativeSelect
          defaultValue={stay?.country_code ?? ""}
          name="country"
          required
        >
          <option disabled value="">
            {t("chooseCountry")}
          </option>
          {countryOptions(i18n.resolvedLanguage).map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label={t("from")}>
        <input
          className={fieldClass}
          max={addMonths(today, 24)}
          name="from"
          onChange={(event) => setFrom(event.target.value)}
          required
          type="date"
          value={from}
        />
      </Field>
      <Field label={t("to")}>
        <input
          className={fieldClass}
          defaultValue={stay?.to_date}
          max={from ? addMonths(from, 12) : undefined}
          min={from > today ? from : today}
          name="to"
          required
          type="date"
        />
      </Field>
      <div className="sm:col-span-2">
        <Field hint={t("privacyHint")} label={t("note")}>
          <textarea
            className={fieldClass}
            defaultValue={stay?.note ?? ""}
            maxLength={300}
            name="note"
            rows={3}
          />
        </Field>
      </div>
      {error && (
        <p className="text-danger text-sm sm:col-span-2" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button loading={saving} type="submit">
          {t("translation:common.save")}
        </Button>
        <Button onClick={onDone} type="button" variant="outline">
          {t("translation:common.cancel")}
        </Button>
      </div>
    </form>
  );
}

function People({ stay }: { stay: Stay }) {
  const { t, i18n } = useTranslation("nearby");
  const people = useQuery({
    queryKey: [
      "nearby",
      "people",
      stay.id,
      stay.town,
      stay.country_code,
      stay.from_date,
      stay.to_date,
    ],
    queryFn: () => peopleNearby(stay),
    // Depends on the member's own visibility, which changes elsewhere.
    staleTime: 0,
  });

  if (people.isPending) {
    return <LoadingSpinner />;
  }
  if (people.isError && !people.data) {
    return (
      <p className="text-danger text-sm" role="alert">
        {t("loadError")}
      </p>
    );
  }
  if (people.data.length === 0) {
    return <p className="text-muted-foreground text-sm">{t("nobody")}</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {people.data.map((person) => (
        <li className="flex gap-3 py-4" key={person.stay_id}>
          <MemberAvatar name={person.name} photo={person.picture} />
          <div className="min-w-0 flex-1">
            <Link
              className="inline-flex min-h-11 max-w-full items-center break-all font-semibold text-primary underline underline-offset-2"
              params={{ uid: person.member_id }}
              to="/users/$uid"
            >
              {person.name}
            </Link>
            <p className="text-muted-foreground text-sm">
              {formatDay(person.from_date, i18n.resolvedLanguage)} –{" "}
              {formatDay(person.to_date, i18n.resolvedLanguage)}
            </p>
            {person.note && (
              <p className="mt-1 whitespace-pre-line break-words text-foreground text-sm">
                {person.note}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-4">
              <MessageButton memberId={person.member_id} />
              <ReportButton id={person.member_id} type="member" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function MyStays({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation("nearby");
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<string>();
  const [removing, setRemoving] = useState<Stay>();
  const stays = useQuery({
    queryKey: ["nearby", "stays", userId],
    queryFn: () => myStays(userId),
  });
  const hidden = useQuery({
    queryKey: ["nearby", "hidden", userId],
    queryFn: isHiddenFromCommunity,
    // Changed on another page, which the member is sent to from here.
    staleTime: 0,
  });

  if (stays.isPending) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  // A failed reload must not take the form away from whoever is writing.
  if (stays.isError && !stays.data) {
    return (
      <div className="text-center">
        <p className="mb-3 text-danger" role="alert">
          {t("loadError")}
        </p>
        <Button onClick={() => void stays.refetch()} variant="outline">
          {t("translation:common.retry")}
        </Button>
      </div>
    );
  }

  const today = earliestToday();
  const current = stays.data.filter((stay) => stay.to_date >= today);
  const past = stays.data.filter((stay) => stay.to_date < today);

  const remove = async (stay: Stay) => {
    try {
      await deleteStay(stay.id);
      await queryClient.invalidateQueries({ queryKey: ["nearby"] });
    } catch {
      toast.error(t("errors.generic"));
    }
  };

  return (
    <div className="space-y-6">
      {hidden.data && (
        <p className="rounded-xl border border-info-line bg-info-soft p-4 text-info text-sm">
          {t("hidden")}{" "}
          <Link
            className="inline-flex min-h-11 items-center font-semibold underline"
            to="/me/settings"
          >
            {t("hiddenLink")}
          </Link>
        </p>
      )}
      {editing === "new" && (
        <StayForm onDone={() => setEditing(undefined)} userId={userId} />
      )}
      {editing !== "new" && current.length < MAX_CURRENT && (
        <Button onClick={() => setEditing("new")}>{t("add")}</Button>
      )}
      {current.length >= MAX_CURRENT && (
        <p className="text-muted-foreground text-sm">
          {t("errors.stay_limit")}
        </p>
      )}
      {stays.data.length === 0 && editing !== "new" && (
        <EmptyState
          description={t("empty.text")}
          icon={MapPin}
          title={t("empty.title")}
        />
      )}
      {[...current, ...past].map((stay) =>
        editing === stay.id ? (
          <StayForm
            key={stay.id}
            onDone={() => setEditing(undefined)}
            stay={stay}
            userId={userId}
          />
        ) : (
          <section
            className="rounded-2xl border border-border bg-card p-4 sm:p-6"
            key={stay.id}
          >
            <h2 className="break-words font-semibold text-foreground text-xl">
              {stay.town},{" "}
              {countryName(stay.country_code, i18n.resolvedLanguage)}
            </h2>
            <p className="text-muted-foreground">
              {formatDay(stay.from_date, i18n.resolvedLanguage)} –{" "}
              {formatDay(stay.to_date, i18n.resolvedLanguage)}
            </p>
            {stay.note && (
              <p className="mt-2 whitespace-pre-line break-words text-foreground text-sm">
                {stay.note}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-3">
              <Button onClick={() => setEditing(stay.id)} variant="outline">
                {t("translation:common.edit")}
              </Button>
              <Button onClick={() => setRemoving(stay)} variant="destructive">
                {t("translation:common.delete")}
              </Button>
            </div>
            {stay.to_date >= today ? (
              <>
                <h3 className="mt-5 font-semibold text-foreground">
                  {t("people")}
                </h3>
                <People stay={stay} />
              </>
            ) : (
              <p className="mt-3 text-muted-foreground text-sm">{t("over")}</p>
            )}
          </section>
        )
      )}
      <ConfirmDialog
        confirmLabel={t("translation:common.delete")}
        description={t("deleteConfirm.text")}
        onConfirm={() => removing && void remove(removing)}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        open={Boolean(removing)}
        title={t("deleteConfirm.title")}
        variant="destructive"
      />
    </div>
  );
}

const NearbyPage: React.FC = () => {
  const { t } = useTranslation("nearby");
  const { currentUser, isSessionReady } = useAuth();

  let content = (
    <div className="flex justify-center py-12">
      <LoadingSpinner size="lg" />
    </div>
  );
  if (isSessionReady) {
    content = currentUser ? (
      <MyStays userId={currentUser.id} />
    ) : (
      <SignInNotice button={t("signIn")} next="/nearby" text={t("signedOut")} />
    );
  }

  return (
    <PageLayout description={t("subtitle")} title={t("title")}>
      <SEOHead description={t("subtitle")} title={t("title")} />
      <div className="mx-auto max-w-3xl space-y-6">
        <SafetyNote>{t("safety")}</SafetyNote>
        {content}
      </div>
    </PageLayout>
  );
};

export default NearbyPage;
