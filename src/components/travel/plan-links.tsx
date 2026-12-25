import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Field, fieldClass } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import {
  createPlanLink,
  type LinkKind,
  type MemberRole,
  planLinks,
  revokePlanLink,
  tripProblem,
} from "@/services/travel/trip-service";

const DAYS = [1, 7, 30, 90, 180];

/** For the owner: links that let a member join or anybody read, and end. */
export function PlanLinks({ planId }: { planId: string }) {
  const { t, i18n } = useTranslation("trips");
  const locale = i18n.resolvedLanguage;
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<LinkKind>("share");
  const [role, setRole] = useState<MemberRole>("viewer");
  const [days, setDays] = useState(30);
  const { data: links = [] } = useQuery({
    queryKey: ["trip", planId, "links"],
    queryFn: () => planLinks(planId),
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["trip", planId, "links"] });
  const create = useMutation({
    mutationFn: () => createPlanLink(planId, kind, days, role),
    onError: (error) => toast.error(t(tripProblem(error))),
    onSettled: refresh,
  });
  const revoke = useMutation({
    mutationFn: revokePlanLink,
    onSuccess: () => create.reset(),
    onError: (error) => toast.error(t(tripProblem(error))),
    onSettled: refresh,
  });
  const copy = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      toast.success(t("copied"));
    } catch {
      // The address is in the field above and can be copied by hand.
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("linkKind")}>
          <select
            className={fieldClass}
            onChange={(event) => setKind(event.target.value as LinkKind)}
            value={kind}
          >
            <option value="share">{t("share")}</option>
            <option value="invite">{t("invite")}</option>
          </select>
        </Field>
        <Field label={t("days")}>
          <select
            className={fieldClass}
            onChange={(event) => setDays(Number(event.target.value))}
            value={days}
          >
            {DAYS.map((count) => (
              <option key={count} value={count}>
                {count.toLocaleString(locale, {
                  style: "unit",
                  unit: "day",
                  unitDisplay: "long",
                })}
              </option>
            ))}
          </select>
        </Field>
        {kind === "invite" && (
          <Field label={t("role")}>
            <select
              className={fieldClass}
              onChange={(event) => setRole(event.target.value as MemberRole)}
              value={role}
            >
              <option value="viewer">{t("viewer")}</option>
              <option value="editor">{t("editor")}</option>
            </select>
          </Field>
        )}
      </div>
      <p className="text-muted-foreground text-sm">
        {t(kind === "share" ? "shareHint" : "inviteHint")}
      </p>
      <Button loading={create.isPending} onClick={() => create.mutate()}>
        {t("createLink")}
      </Button>
      {create.data && (
        <div className="space-y-2 rounded-xl border border-success-line bg-success-soft p-4">
          <Field label={t("once")}>
            <input
              className={fieldClass}
              data-testid="new-link"
              onFocus={(event) => event.target.select()}
              readOnly
              value={create.data}
            />
          </Field>
          <Button onClick={() => void copy(create.data)} variant="outline">
            {t("copy")}
          </Button>
        </div>
      )}
      <ul className="space-y-2">
        {links.map((link) => (
          <li
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm"
            data-testid="plan-link"
            key={link.id}
          >
            <span>
              {t(link.kind)}
              {link.role && ` (${t(link.role)})`},{" "}
              {t("until", {
                date: new Date(link.expires_at).toLocaleDateString(locale),
              })}
            </span>
            <Button
              loading={revoke.isPending}
              onClick={() => revoke.mutate(link.id)}
              size="sm"
              variant="outline"
            >
              {t("revoke")}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
