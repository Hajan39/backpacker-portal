import { ChevronLeft, ChevronRight } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  addDays,
  addMonth,
  covers,
  monthOf,
  type Period,
  weeksOf,
} from "@/services/rentals/rental-days";
import { formatDay } from "@/utils/local-date";

export type DayState =
  | "free"
  | "past"
  | "taken"
  | "own"
  | "pending"
  | "approved"
  | "active";
export type MarkedPeriod = Period & {
  state: Exclude<DayState, "free" | "past">;
};

// A sign besides the colour, for whoever cannot tell the colours apart.
const LOOKS: Record<DayState, { sign: string; className: string }> = {
  free: { sign: "", className: "border-slate-200 bg-white text-slate-900" },
  past: { sign: "", className: "border-transparent text-slate-500" },
  taken: {
    sign: "×",
    className: "border-slate-300 bg-slate-200 text-slate-700",
  },
  own: {
    sign: "–",
    className: "border-slate-300 bg-slate-200 text-slate-700",
  },
  pending: {
    sign: "?",
    className: "border-amber-300 bg-amber-50 text-amber-950",
  },
  approved: {
    sign: "✓",
    className: "border-green-300 bg-green-100 text-green-900",
  },
  active: { sign: "→", className: "border-blue-300 bg-blue-100 text-blue-900" },
};
const CHOSEN = "border-primary-700 bg-primary-700 text-white";
// The strongest one names the day: a request never hides a rental.
const ORDER: DayState[] = ["active", "approved", "own", "taken", "pending"];
const STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

type Props = {
  marked: MarkedPeriod[];
  /** The first and the last day that can be chosen. */
  min: string;
  max: string | null;
  chosen?: { first: string; last: string };
  onChoose?: (day: string) => void;
};

/** One month of days. With onChoose the days are buttons, moved in by arrows. */
export function AvailabilityCalendar({
  marked,
  min,
  max,
  chosen,
  onChoose,
}: Props) {
  const { t, i18n } = useTranslation("rentals");
  const language = i18n.resolvedLanguage;
  const [month, setMonth] = useState(monthOf(chosen?.first || min));
  const [current, setCurrent] = useState(chosen?.first || min);
  const table = useRef<HTMLTableElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) {
      moved.current = false;
      table.current
        ?.querySelector<HTMLButtonElement>(`[data-day="${current}"]`)
        ?.focus();
    }
  }, [current]);

  const stateOf = (day: string): DayState => {
    if (day < min || (max !== null && day > max)) {
      return "past";
    }
    const states = marked.filter((p) => covers(p, day)).map((p) => p.state);
    return (
      ORDER.find((state) => (states as DayState[]).includes(state)) ?? "free"
    );
  };
  const isChosen = (day: string) =>
    Boolean(
      chosen?.first &&
        chosen.first <= day &&
        day <= (chosen.last || chosen.first)
    );
  const turn = (count: number) => {
    const next = addMonth(month, count);
    setMonth(next);
    setCurrent(monthOf(min) === next ? min : `${next}-01`);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const day = addDays(current, step);
    if (monthOf(day) >= monthOf(min)) {
      moved.current = true;
      setMonth(monthOf(day));
      setCurrent(day);
    }
  };

  const weeks = weeksOf(month);
  const title = new Date(`${month}-01T00:00:00Z`).toLocaleDateString(language, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    // 2024-01-01 was a Monday.
    new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(language, {
      weekday: "short",
      timeZone: "UTC",
    })
  );
  const legend: DayState[] = [
    "free",
    ...ORDER.filter((state) => marked.some((p) => p.state === state)),
  ];

  return (
    <div className="max-w-md" data-testid="rental-calendar">
      <div className="mb-2 flex items-center justify-between">
        <button
          aria-label={t("calendar.previous")}
          className="flex size-11 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
          disabled={month <= monthOf(min)}
          onClick={() => turn(-1)}
          type="button"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <p aria-live="polite" className="font-semibold text-slate-900">
          {title}
        </p>
        <button
          aria-label={t("calendar.next")}
          className="flex size-11 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
          disabled={max !== null && month >= monthOf(max)}
          onClick={() => turn(1)}
          type="button"
        >
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
      <table
        className="w-full table-fixed border-separate border-spacing-1"
        ref={table}
      >
        <caption className="sr-only">
          {t("calendar.label")}: {title}
        </caption>
        <thead>
          <tr>
            {weekdays.map((name) => (
              <th
                className="pb-1 font-medium text-slate-600 text-xs"
                key={name}
                scope="col"
              >
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.find(Boolean)}>
              {week.map((day, index) => {
                if (!day) {
                  // biome-ignore lint/suspicious/noArrayIndexKey: an empty cell has no other name.
                  return <td key={index} />;
                }
                const state = stateOf(day);
                const { sign, className } = LOOKS[state];
                const picked = isChosen(day);
                const look = `flex min-h-11 w-full flex-col items-center justify-center rounded-md border text-sm ${picked ? CHOSEN : className}`;
                const label = `${formatDay(day, language)}, ${picked ? t("calendar.chosen") : t(`calendar.${state}`)}`;
                const content = (
                  <>
                    <span
                      aria-hidden
                      className={
                        state === "taken" && !picked ? "line-through" : ""
                      }
                    >
                      {Number(day.slice(8))}
                    </span>
                    {sign && !picked && (
                      <span aria-hidden className="text-xs leading-none">
                        {sign}
                      </span>
                    )}
                  </>
                );
                return (
                  <td className="p-0" key={day}>
                    {onChoose ? (
                      <button
                        aria-disabled={state !== "free" && state !== "pending"}
                        aria-label={label}
                        aria-pressed={picked}
                        className={`${look} focus-visible:outline-2 focus-visible:outline-primary-700 focus-visible:outline-offset-1`}
                        data-day={day}
                        onClick={() => {
                          setCurrent(day);
                          if (state === "free" || state === "pending") {
                            onChoose(day);
                          }
                        }}
                        onKeyDown={onKeyDown}
                        tabIndex={day === current ? 0 : -1}
                        type="button"
                      >
                        {content}
                      </button>
                    ) : (
                      <span className={look}>
                        {content}
                        <span className="sr-only">{label}</span>
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-slate-700 text-sm">
        {legend.map((state) => (
          <li className="flex items-center gap-1.5" key={state}>
            <span
              aria-hidden
              className={`flex size-5 items-center justify-center rounded border text-xs ${LOOKS[state].className}`}
            >
              {LOOKS[state].sign}
            </span>
            {t(`calendar.${state}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
