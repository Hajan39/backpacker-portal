/** Why a waiting text may need more attention. Hints: a person decides. */
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import {
  getPostSignals,
  type PostSignal,
  type WaitingPost,
} from "@/services/admin/admin-service";

const FILTERS = [
  ["all", "Vše"],
  ["with", "Se signálem"],
  ["without", "Bez signálu"],
] as const;
type Filter = (typeof FILTERS)[number][0];

const DAY_WORDS: Record<string, string> = { one: "den", few: "dny" };
const days = (count: number) =>
  `${count} ${DAY_WORDS[new Intl.PluralRules("cs").select(count)] ?? "dní"}`;

function reasonOf({ kind, amount, words }: PostSignal): string {
  switch (kind) {
    case "similar_text":
      return `Text se z ${amount} % shoduje s jiným`;
    case "similar_title":
      return "Podobný název a místo má";
    case "links":
      return `Hodně odkazů: ${amount}`;
    case "new_account":
      return amount < 1 ? "Účet je z dneška" : `Účet je starý ${days(amount)}`;
    case "pasted":
      return `Vloženo najednou: ${amount} % textu`;
    case "fast":
      return `Napsáno nezvykle rychle: ${amount} s`;
    case "phrases":
      return `Obraty časté v textech od AI: ${words?.join(", ")}`;
    default:
      return kind;
  }
}

/** The posts to show, the signals of each and the controls above the list. */
export function usePostSignals(posts: WaitingPost[]) {
  const [filter, setFilter] = useState<Filter>("all");
  const [byAge, setByAge] = useState(true);
  const { data, isError } = useQuery({
    queryKey: ["admin-posts", "signals"],
    queryFn: getPostSignals,
  });
  const of = (post: WaitingPost) =>
    data?.filter(({ id }) => id === post.id) ?? [];
  const count = (post: WaitingPost) => of(post).length;
  const wanted = data
    ? posts.filter(
        (post) => filter === "all" || (filter === "with") === count(post) > 0
      )
    : posts;
  return {
    // They come from the oldest; the sort keeps that among equals.
    shown: byAge ? wanted : [...wanted].sort((a, b) => count(b) - count(a)),
    signalsOf: (post: WaitingPost) => (data ? of(post) : undefined),
    controls: (
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {isError ? (
          <p className="text-danger text-sm" role="alert">
            Signály se nenačetly. Čtěte pozorně všechny texty.
          </p>
        ) : (
          <>
            <Segmented aria-label="Signály" role="group">
              {FILTERS.map(([value, label]) => (
                <SegmentedItem
                  aria-pressed={filter === value}
                  key={value}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </SegmentedItem>
              ))}
            </Segmented>
            <NativeSelect
              aria-label="Řazení"
              className="w-auto"
              onChange={(event) => setByAge(event.target.value === "age")}
              value={byAge ? "age" : "signals"}
            >
              <option value="age">Od nejstarších</option>
              <option value="signals">Nejvíc signálů</option>
            </NativeSelect>
          </>
        )}
        {wanted.length === 0 && posts.length > 0 && (
          <p className="w-full text-muted-foreground text-sm">
            Takový text tu není.
          </p>
        )}
      </div>
    ),
  };
}

/** Nothing until the signals are known. */
export function PostSignals({ signals }: { signals?: PostSignal[] }) {
  if (!signals) {
    return null;
  }
  if (signals.length === 0) {
    return (
      <Badge className="w-fit self-start bg-success-soft text-success">
        Bez signálů
      </Badge>
    );
  }
  return (
    <ul
      aria-label="Signály"
      className="space-y-1 rounded-lg bg-warning-soft p-3 text-sm text-warning"
    >
      {signals.map((signal) => (
        <li className="wrap-anywhere" key={signal.kind}>
          {reasonOf(signal)}
          {signal.other_title && ": "}
          {signal.other_id ? (
            <Link
              className="underline underline-offset-2"
              params={{ logId: signal.other_id }}
              target="_blank"
              to="/travel-logs/$logId"
            >
              {signal.other_title}
            </Link>
          ) : (
            signal.other_title && `${signal.other_title} (také čeká)`
          )}
        </li>
      ))}
    </ul>
  );
}
