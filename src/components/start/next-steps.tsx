import { Link, type LinkProps } from "@tanstack/react-router";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { requestAuth } from "@/components/layout/auth-events";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { trackStep } from "@/services/analytics/steps";
import { isFeatureEnabled } from "@/settings/features";

type Step = {
  action: "sell" | "lend" | "watch" | "plan" | "budget" | "packing";
  to: LinkProps["to"];
  search?: { for: "rent" };
  /** Guests register first and come back to it. */
  members?: boolean;
};

const WATCH: Step = { action: "watch", to: "/me/watches", members: true };
const STEPS: Record<"sale" | "rent" | "trips", Step[]> = {
  sale: [{ action: "sell", to: "/me/listings/create", members: true }, WATCH],
  rent: [
    {
      action: "lend",
      to: "/me/listings/create",
      search: { for: "rent" },
      members: true,
    },
    WATCH,
  ],
  trips: [
    { action: "plan", to: "/me/travel/create", members: true },
    { action: "budget", to: "/tools/budget" },
    { action: "packing", to: "/tools/checklist" },
  ],
};

function Box({ area }: { area: keyof typeof STEPS }) {
  const { t } = useTranslation("start");
  const { currentUser } = useAuth();
  const steps = STEPS[area].filter(
    (step) => step !== WATCH || isFeatureEnabled("watches")
  );
  return (
    <section
      aria-labelledby={`start-${area}`}
      className="my-8 rounded-2xl border border-border bg-card p-6 text-center"
    >
      <h2
        className="font-semibold text-foreground text-xl"
        id={`start-${area}`}
      >
        {t(`${area}.title`)}
      </h2>
      <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
        {t(`${area}.text`)}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        {steps.map(({ action, to, search, members }, index) => {
          const look = index === 0 ? "default" : "outline";
          const count = () => trackStep("start_click", { area, action });
          return members && !currentUser ? (
            <Button
              key={action}
              onClick={() => {
                count();
                requestAuth({
                  mode: "register",
                  next: search ? `${to}?for=${search.for}` : to,
                });
              }}
              variant={look}
            >
              {t(action)}
            </Button>
          ) : (
            <Button asChild key={action} variant={look}>
              <Link onClick={count} search={search as never} to={to}>
                {t(action)}
              </Link>
            </Button>
          );
        })}
      </div>
    </section>
  );
}

/** What to do in an area where members have not put much yet. */
export const NextSteps = (props: { area: keyof typeof STEPS }) => (
  <Suspense fallback={null}>
    <Box {...props} />
  </Suspense>
);
