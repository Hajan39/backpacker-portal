import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  type ContentItem,
  type ContentState,
  type ContentType,
  findContent,
  hideContent,
  restoreContent,
} from "@/services/admin/admin-service";
import { ListState, Pager } from "./admin-page";
import { czechTime, problemOf, STATE_NAMES } from "./admin-texts";
import { ReasonForm } from "./reason-form";

const PAGE = 25;
const LOOK: Record<string, string> = {
  live: "bg-success-soft text-success",
  hidden: "bg-danger-soft text-danger",
  waiting: "bg-warning-soft text-warning",
  ended: "bg-muted text-foreground",
};

function Item({ item, type }: { item: ContentItem; type: ContentType }) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const reload = () => {
    for (const key of ["admin-content", "admin-overview", "admin-member"]) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
  const hide = useMutation({
    mutationFn: (reason: string) => hideContent(type, item.id, reason),
    onSuccess: reload,
  });
  const restore = useMutation({
    mutationFn: () => restoreContent(type, item.id),
    onSuccess: reload,
  });
  return (
    <Card className="gap-3 p-4" data-testid="admin-content-item">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="wrap-anywhere min-w-0 font-semibold text-lg">
          {item.title}
        </h2>
        <Badge className={LOOK[item.state]}>
          {STATE_NAMES[item.state as ContentState]}
        </Badge>
      </div>
      <p className="text-muted-foreground text-sm">
        {czechTime(item.created_at)}
        {item.owner_id && (
          <>
            {", "}
            <Link
              className="text-primary underline underline-offset-2"
              params={{ id: item.owner_id }}
              to="/admin/members/$id"
            >
              {item.owner_name}
            </Link>
          </>
        )}
      </p>
      {item.body && item.body !== item.title && (
        <p className="wrap-anywhere max-h-60 overflow-y-auto whitespace-pre-line text-sm">
          {item.body}
        </p>
      )}
      {item.reason && (
        <p className="wrap-anywhere text-sm">
          <strong>Důvod skrytí:</strong> {item.reason}
        </p>
      )}
      {restore.isError && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(restore.error)}
        </p>
      )}
      {asking ? (
        <ReasonForm
          action="Skrýt"
          error={hide.error}
          onCancel={() => setAsking(false)}
          onSubmit={(reason) => hide.mutate(reason)}
          pending={hide.isPending}
        >
          {type === "ride" && (
            <p className="text-sm">
              Jízda se zruší a spolucestující dostanou zprávu. Vrátit se nedá.
            </p>
          )}
        </ReasonForm>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {(item.state === "live" || item.state === "waiting") && (
            <Button
              onClick={() => setAsking(true)}
              type="button"
              variant="destructive"
            >
              Skrýt
            </Button>
          )}
          {item.state === "hidden" && type !== "ride" && (
            <Button
              loading={restore.isPending}
              onClick={() => restore.mutate()}
              type="button"
              variant="outline"
            >
              Vrátit na web
            </Button>
          )}
          {item.state !== "hidden" && (
            <a
              className="inline-flex min-h-11 items-center px-2 text-primary underline underline-offset-2"
              href={item.link}
              rel="noopener"
              target="_blank"
            >
              Otevřít na webu
            </a>
          )}
        </div>
      )}
    </Card>
  );
}

type ContentListProps = {
  type: ContentType;
  state: ContentState;
  search?: string;
  member?: string;
};

export function ContentList({
  type,
  state,
  search = "",
  member,
}: ContentListProps) {
  const filter = `${type}/${state}/${search}/${member}`;
  // A page belongs to one question; another question starts from the first.
  const [at, setAt] = useState({ filter, page: 0 });
  const page = at.filter === filter ? at.page : 0;
  const query = useQuery({
    queryKey: ["admin-content", type, state, search, member, page],
    queryFn: () => findContent({ type, state, search, member, page }),
  });
  const total = query.data?.[0]?.total ?? 0;
  return (
    <>
      {total > 0 && (
        <p className="mb-3 text-muted-foreground text-sm">Celkem {total}</p>
      )}
      <ListState empty={query.data?.length === 0} query={query} />
      <div className="space-y-4">
        {query.data?.map((item) => (
          <Item item={item} key={`${item.id}-${item.state}`} type={type} />
        ))}
      </div>
      <Pager
        onChange={(next) => setAt({ filter, page: next })}
        page={page}
        size={PAGE}
        total={total}
      />
    </>
  );
}
