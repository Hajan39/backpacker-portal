import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useId, useState } from "react";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Notice } from "@/components/common/notice";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  confirmCode,
  getSecondStep,
} from "@/services/admin/second-step-service";

const PROBLEMS: Record<string, string> = {
  mfa_verification_failed:
    "Kód nesouhlasí. Zkuste nový a ověřte, že má telefon správný čas.",
  mfa_totp_enroll_not_enabled:
    "Supabase má druhé ověření vypnuté. Zapněte ho v Authentication, Sign In / Providers, Multi-Factor (TOTP).",
  over_request_rate_limit: "Příliš mnoho pokusů. Zkuste to za pár minut.",
};
export const secondStepProblem = (error: unknown) =>
  PROBLEMS[(error as { code?: string } | null)?.code ?? ""] ??
  "Nepovedlo se to. Zkuste to znovu.";

export function useSecondStep() {
  const { currentUser } = useAuth();
  return useQuery({
    queryKey: ["second-step", currentUser?.id],
    queryFn: getSecondStep,
    enabled: Boolean(currentUser),
    retry: 1,
  });
}

type CodeFormProps = { factor: string; action: string; onDone?: () => void };

/** The six digits from the paired app. */
export function CodeForm({ factor, action, onDone }: CodeFormProps) {
  const id = useId();
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const confirm = useMutation({
    mutationFn: () => confirmCode(factor, code),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["second-step"] });
      onDone?.();
    },
    onError: () => setCode(""),
  });
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.length === 6) {
          confirm.mutate();
        }
      }}
    >
      <Label className="leading-5" htmlFor={id} required>
        Šestimístný kód z aplikace
      </Label>
      <Input
        autoComplete="one-time-code"
        className="max-w-48 font-mono tracking-widest"
        id={id}
        inputMode="numeric"
        maxLength={7}
        onChange={(event) =>
          setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
        }
        required
        value={code}
      />
      {confirm.isError && (
        <p className="text-danger text-sm" role="alert">
          {secondStepProblem(confirm.error)}
        </p>
      )}
      <Button
        disabled={code.length < 6}
        loading={confirm.isPending}
        type="submit"
      >
        {action}
      </Button>
    </form>
  );
}

/**
 * Asks for the code before any page of the administration opens. It only spares
 * a page full of refusals: the database is what refuses.
 */
export function SecondStepGate({ children }: { children: ReactNode }) {
  const { data, isPending } = useSecondStep();
  if (isPending) {
    return <LoadingSpinner />;
  }
  if (!data?.factor || data.done) {
    return children;
  }
  return (
    <div lang="cs">
      <PageLayout maxWidth="xl" title="Potvrzení správce">
        <SEOHead
          description="Potvrzení správce"
          noIndex={true}
          title="Potvrzení správce"
        />
        <Card className="max-w-lg gap-4 p-5">
          <p>Otevřete ověřovací aplikaci v telefonu a opište z ní kód.</p>
          <CodeForm action="Pokračovat" factor={data.factor} />
          <p className="text-muted-foreground text-sm">
            Nemáte telefon? Postup je v souboru docs/administration.md, část
            Second step.
          </p>
        </Card>
      </PageLayout>
    </div>
  );
}

export function SecondStepReminder() {
  const { data } = useSecondStep();
  if (!data || data.factor) {
    return null;
  }
  return (
    <Notice className="mb-8" tone="warning">
      Správu teď chrání jen vaše heslo.{" "}
      <Link
        className="font-medium text-primary underline underline-offset-2"
        to="/admin/security"
      >
        Zapnout druhé ověření
      </Link>
    </Notice>
  );
}
