import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  type FormStep,
  furthestStep,
  type Problems,
  stepOf,
} from "./form-step";

declare module "@tanstack/react-router" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: only an interface can be extended.
  interface HistoryState {
    /** Which step of a long form is open. */
    formStep?: number;
  }
}

type Options<Field extends string> = {
  steps: readonly FormStep<Field>[];
  problems: Problems<Field>;
  /** Something that exists is changed: every step opens at once. */
  editing: boolean;
  /** The values come from a draft, so a later step may be open after a reload. */
  resumed: boolean;
};

/**
 * Which step is open. It is kept in the history of the browser, so that the back
 * button of a phone goes one step back. Every step of a new thing is one entry,
 * which is why going back moves in the history instead of adding to it.
 */
export function useFormSteps<Field extends string>({
  steps,
  problems,
  editing,
  resumed,
}: Options<Field>) {
  const router = useRouter();
  const navigate = useNavigate();
  const wanted = useRouterState({
    select: ({ location }) => location.state.formStep ?? 0,
  });
  const furthest = editing ? steps.length - 1 : furthestStep(steps, problems);
  const index = Math.min(wanted, furthest);
  const [tried, setTried] = useState<ReadonlySet<string>>(new Set());

  // "Back" after sending leads to the last step of an empty form.
  const [empty] = useState(!(editing || resumed));
  const started = useRef(false);
  const goingTo = useRef<number>(undefined);
  useEffect(() => {
    if (wanted === 0) {
      started.current = true;
    }
    if (wanted === goingTo.current) {
      goingTo.current = undefined;
    }
    const target = empty && !started.current ? 0 : index;
    if (!editing && target < wanted && goingTo.current !== target) {
      goingTo.current = target;
      router.history.go(target - wanted);
    }
  }, [editing, empty, index, router, wanted]);

  const go = (target: number) => {
    if (target === index) {
      return;
    }
    if (!editing && target < index) {
      router.history.go(target - wanted);
      return;
    }
    void navigate({
      to: ".",
      search: true,
      state: (state) => ({ ...state, formStep: target }),
      resetScroll: false,
    });
  };

  return {
    steps,
    index,
    step: steps[index],
    editing,
    isLast: index === steps.length - 1,
    go,
    /** Opens the step with this field. */
    open: (field: Field) => go(stepOf(steps, field)),
    /** Shows what is wrong in these steps from now on. */
    show: (shown: readonly FormStep<Field>[]) =>
      setTried((before) => new Set([...before, ...shown.map((s) => s.name)])),
    wrongIn: ({ fields }: FormStep<Field>) =>
      fields.filter((field) => problems[field]),
    /** The words for a field, once somebody tried to go on. */
    problem: (field: Field) =>
      tried.has(steps[stepOf(steps, field)]?.name)
        ? problems[field]
        : undefined,
  };
}

export type FormSteps<Field extends string> = ReturnType<
  typeof useFormSteps<Field>
>;
