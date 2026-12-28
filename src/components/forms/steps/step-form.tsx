import { useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import type { FormSteps } from "./use-form-steps";

type StepFormProps<Field extends string> = {
  steps: FormSteps<Field>;
  /** The fields of the open step. */
  children: ReactNode;
  onSend: () => void;
  sending: boolean;
  submitLabel: string;
  onCancel?: () => void;
  cancelLabel?: string;
  /** Why it was not saved. */
  error?: string | null;
  /** The field the server refused. Its step opens. */
  errorField?: Field;
};

/** A long form, one step at a time. The last step sends. */
export function StepForm<Field extends string>({
  steps,
  children,
  onSend,
  sending,
  submitLabel,
  onCancel,
  cancelLabel,
  error,
  errorField,
}: StepFormProps<Field>) {
  const { t } = useTranslation();
  const router = useRouter();
  const { index, step, editing, isLast } = steps;
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step.name);
  const toMistake = useRef(false);
  const [attempt, setAttempt] = useState(0);

  // A new step starts at its top, and a screen reader hears its name.
  // biome-ignore lint/correctness/useExhaustiveDependencies: every attempt counts, also one with the same mistake.
  useEffect(() => {
    const changed = shownStep.current !== step.name;
    shownStep.current = step.name;
    if (changed) {
      formRef.current?.scrollIntoView();
    }
    // An earlier step opens a moment later, and its field comes with it.
    const mistake =
      toMistake.current &&
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (mistake) {
      toMistake.current = false;
      mistake.focus();
    } else if (changed) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [step.name, attempt]);

  // The router puts an earlier step back to where it was left: at its end.
  useEffect(
    () =>
      router.subscribe("onRendered", ({ fromLocation, toLocation }) => {
        if (
          fromLocation?.pathname === toLocation.pathname &&
          fromLocation.state.formStep !== toLocation.state.formStep
        ) {
          formRef.current?.scrollIntoView();
          alertRef.current?.scrollIntoView({ block: "nearest" });
          formRef.current
            ?.querySelector('[aria-invalid="true"]:focus')
            ?.scrollIntoView({ block: "center" });
        }
      }),
    [router]
  );

  const { open } = steps;
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    if (error && errorField) {
      openRef.current(errorField);
    }
  }, [error, errorField]);
  // Going on after a refusal answers it.
  const [answered, setAnswered] = useState(false);
  const showError =
    error &&
    !answered &&
    (editing || isLast || (errorField && step.fields.includes(errorField)));
  useEffect(() => {
    if (showError) {
      alertRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [showError]);

  /** Shows the mistakes of these steps and goes to the first one. */
  const stopAt = (checked: typeof steps.steps): boolean => {
    const wrong = checked.find((one) => steps.wrongIn(one).length > 0);
    if (!wrong) {
      return false;
    }
    toMistake.current = true;
    steps.show([wrong]);
    setAttempt((count) => count + 1);
    steps.go(steps.steps.indexOf(wrong));
    return true;
  };

  // What only the browser knows, such as half a date.
  const stepIsRight = () =>
    !stopAt([step]) && Boolean(formRef.current?.reportValidity());

  const submit = () => {
    if (sending || !stepIsRight()) {
      return;
    }
    if (!(editing || isLast)) {
      setAnswered(true);
      steps.go(index + 1);
    } else if (!stopAt(steps.steps)) {
      setAnswered(false);
      onSend();
    }
  };

  return (
    <form
      className="scroll-mt-20 space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        submit();
      }}
      ref={formRef}
    >
      {editing ? (
        <nav aria-label={t("steps.all")}>
          <Segmented className="flex-wrap">
            {steps.steps.map(({ name, title }, at) => (
              <SegmentedItem
                aria-pressed={at === index}
                key={name}
                onClick={() => at !== index && stepIsRight() && steps.go(at)}
              >
                {title}
              </SegmentedItem>
            ))}
          </Segmented>
        </nav>
      ) : (
        <ol aria-label={t("steps.all")} className="flex gap-1.5">
          {steps.steps.map(({ name, title }, at) => (
            <li
              aria-current={at === index ? "step" : undefined}
              className="min-w-0 flex-1 space-y-1.5"
              key={name}
            >
              <div
                className={cn(
                  "h-1.5 rounded-full",
                  at <= index ? "bg-primary" : "bg-muted-strong"
                )}
              />
              <span
                className={cn(
                  "text-xs max-sm:sr-only",
                  at === index
                    ? "font-medium text-foreground"
                    : "text-muted-foreground"
                )}
              >
                {title}
              </span>
            </li>
          ))}
        </ol>
      )}

      <Card>
        <CardHeader>
          <h2
            className="font-semibold text-lg leading-tight outline-none"
            ref={headingRef}
            tabIndex={-1}
          >
            {!editing && (
              <span className="block pb-1 font-normal text-muted-foreground text-sm">
                {t("steps.count", {
                  current: index + 1,
                  total: steps.steps.length,
                })}{" "}
              </span>
            )}
            {step.title}
          </h2>
        </CardHeader>
        <CardContent className="space-y-4">{children}</CardContent>
      </Card>

      {showError && (
        <div className="scroll-mb-20" ref={alertRef}>
          <ErrorMessage message={error} />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {index > 0 && !editing ? (
          <Button
            disabled={sending}
            onClick={() => steps.go(index - 1)}
            type="button"
            variant="outline"
          >
            {t("common.back", "Back")}
          </Button>
        ) : (
          onCancel && (
            <Button
              disabled={sending}
              onClick={onCancel}
              type="button"
              variant="outline"
            >
              {cancelLabel || t("common.cancel", "Cancel")}
            </Button>
          )
        )}
        <Button
          className="max-sm:flex-1"
          loading={sending}
          loadingText={t("common.saving", "Saving...")}
          type="submit"
        >
          {editing || isLast ? submitLabel : t("steps.next")}
        </Button>
      </div>
    </form>
  );
}
