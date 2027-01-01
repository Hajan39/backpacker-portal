import { useAuth } from "@contexts/auth/auth-context";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Flag } from "lucide-react";
import { type FormEvent, Suspense, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  REPORT_REASONS,
  type ReportReason,
  type ReportTarget,
  sendReport,
} from "@/services/trust/trust-service";

type Target = { type: ReportTarget; id: string };

function ReportForm({ type, id }: Target) {
  const { t } = useTranslation("trust");
  const detailsId = useId();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const send = useMutation({
    mutationFn: (chosen: ReportReason) => sendReport(type, id, chosen, details),
  });

  if (send.isSuccess) {
    return (
      <output className="block text-foreground">
        {t(send.data ? "report.done" : "report.already")}
      </output>
    );
  }
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (reason) {
      send.mutate(reason);
    }
  };
  const limited = (send.error as { code?: string } | null)?.code === "PT429";
  return (
    <form className="space-y-4" onSubmit={submit}>
      <Choice
        help="report.reason"
        label={t("report.reason")}
        name="reason"
        onChange={setReason}
        options={REPORT_REASONS.map((value) => ({
          value,
          label: t(`report.reasons.${value}`),
        }))}
        required
        value={reason}
      />
      <div>
        <Label
          className="mb-1 leading-5"
          help="report.details"
          htmlFor={detailsId}
        >
          {t("report.details")}
        </Label>
        <Textarea
          id={detailsId}
          maxLength={1000}
          onChange={(event) => setDetails(event.target.value)}
          rows={3}
          value={details}
        />
      </div>
      {send.isError && (
        <p className="text-danger text-sm" role="alert">
          {t(limited ? "report.limit" : "report.failed")}
        </p>
      )}
      <Button disabled={!reason} loading={send.isPending} type="submit">
        {t("report.send")}
      </Button>
    </form>
  );
}

function ReportDialog({ type, id }: Target) {
  const { t } = useTranslation("trust");
  const { currentUser } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="inline-flex min-h-11 items-center gap-1.5 text-muted-foreground text-sm underline underline-offset-2"
        onClick={() => setOpen(true)}
        type="button"
      >
        <Flag aria-hidden className="size-4" />
        {t("report.button")}
      </button>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("report.title")}</DialogTitle>
            <DialogDescription>
              {t(currentUser ? "report.privacy" : "report.guest")}
            </DialogDescription>
          </DialogHeader>
          {currentUser ? (
            <ReportForm id={id} type={type} />
          ) : (
            <Link
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
              to="/info/contact"
            >
              {t("report.contact")}
            </Link>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Tells the moderators about something that breaks the rules. Its texts load
 * late: only the button waits for them, not the whole page around it.
 */
export function ReportButton(target: Target) {
  return (
    <Suspense fallback={<span className="inline-block min-h-11" />}>
      <ReportDialog {...target} />
    </Suspense>
  );
}
