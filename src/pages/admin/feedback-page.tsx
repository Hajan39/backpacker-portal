import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  AdminPage,
  Choices,
  ListState,
  Pager,
} from "@/components/admin/admin-page";
import { czechTime, problemOf } from "@/components/admin/admin-texts";
import { Field } from "@/components/admin/field";
import { ReasonForm } from "@/components/admin/reason-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import {
  FEEDBACK_STATUSES,
  type FeedbackItem,
  getFeedbackItems,
  hideContent,
  restoreContent,
  setFeedbackStatus,
} from "@/services/admin/admin-service";

const STATES = ["open", "closed", "all"] as const;
type State = (typeof STATES)[number];
const STATE_NAMES: Record<State, string> = {
  open: "Otevřené",
  closed: "Uzavřené",
  all: "Vše",
};
const STATUS_NAMES: Record<string, string> = {
  open: "Nové",
  "under-review": "Posuzuje se",
  planned: "Naplánované",
  "in-progress": "Pracuje se na tom",
  completed: "Hotové",
  rejected: "Zamítnuté",
  duplicate: "Už tu je",
};
const TYPES: Record<string, string> = {
  bug: "Chyba",
  feature: "Návrh funkce",
  improvement: "Vylepšení",
  question: "Otázka",
  other: "Jiné",
};
const PAGE = 25;

function Item({ item }: { item: FeedbackItem }) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const act = useMutation({
    mutationFn: (action: () => Promise<void>) => action(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-feedback"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });
  const known = (FEEDBACK_STATUSES as readonly string[]).includes(item.status);
  return (
    <Card className="gap-3 p-4" data-testid="admin-feedback">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="wrap-anywhere min-w-0 font-semibold text-lg">
          {TYPES[item.type.toLowerCase()] ?? item.type}: {item.title}
        </h2>
        {item.hidden && (
          <Badge className="bg-danger-soft text-danger">Skryté</Badge>
        )}
      </div>
      <p className="text-muted-foreground text-sm">
        {czechTime(item.created_at)},{" "}
        <Link
          className="text-primary underline underline-offset-2"
          params={{ id: item.user_id }}
          to="/admin/members/$id"
        >
          {item.user_name}
        </Link>
        , hlasů {item.votes}, komentářů {item.comments}
        {item.category?.toLowerCase() === "security" &&
          ". Bezpečnost: ostatní členové to nevidí."}
      </p>
      <p className="wrap-anywhere whitespace-pre-line">{item.description}</p>
      {item.page_url && (
        <p className="break-all text-muted-foreground text-sm">
          Odesláno ze stránky {item.page_url}
        </p>
      )}
      <Field
        className="sm:max-w-xs"
        help="Uvidí ho každý, kdo podnět čte."
        label="Stav"
      >
        {(id) => (
          <NativeSelect
            disabled={act.isPending}
            id={id}
            onChange={(event) => {
              const status = event.target.value;
              act.mutate(() => setFeedbackStatus(item.id, status));
            }}
            value={item.status}
          >
            {!known && <option value={item.status}>{item.status}</option>}
            {FEEDBACK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_NAMES[status]}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      {act.isError && !asking && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(act.error)}
        </p>
      )}
      {asking ? (
        <ReasonForm
          action="Skrýt"
          error={act.error}
          onCancel={() => setAsking(false)}
          onSubmit={(reason) =>
            act.mutate(() => hideContent("feedback", item.id, reason))
          }
          pending={act.isPending}
        />
      ) : (
        <div>
          {item.hidden ? (
            <Button
              loading={act.isPending}
              onClick={() =>
                act.mutate(() => restoreContent("feedback", item.id))
              }
              type="button"
              variant="outline"
            >
              Vrátit na web
            </Button>
          ) : (
            <Button
              onClick={() => setAsking(true)}
              type="button"
              variant="destructive"
            >
              Skrýt
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

const FeedbackAdminPage: React.FC = () => {
  const [state, setState] = useState<State>("open");
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["admin-feedback", state, page],
    queryFn: () => getFeedbackItems(state, page),
  });
  return (
    <AdminPage
      filters={
        <Choices
          label="Stav"
          names={STATE_NAMES}
          onChange={(value) => {
            setState(value);
            setPage(0);
          }}
          options={STATES}
          value={state}
        />
      }
      title="Zpětná vazba"
    >
      <ListState empty={query.data?.length === 0} query={query} />
      <div className="space-y-4">
        {query.data?.map((item) => (
          <Item item={item} key={`${item.id}-${item.status}-${item.hidden}`} />
        ))}
      </div>
      <Pager
        onChange={setPage}
        page={page}
        size={PAGE}
        total={query.data?.[0]?.total ?? 0}
      />
    </AdminPage>
  );
};

export default FeedbackAdminPage;
