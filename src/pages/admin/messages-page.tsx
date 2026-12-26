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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  type ContactMessage,
  getMessages,
  setMessage,
} from "@/services/admin/admin-service";

const STATUSES = ["pending", "read", "responded", "all"] as const;
type Status = (typeof STATUSES)[number];
const NAMES: Record<Status, string> = {
  pending: "Nové",
  read: "Přečtené",
  responded: "Zodpovězené",
  all: "Všechny",
};
const PAGE = 25;

function Message({ message }: { message: ContactMessage }) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const move = useMutation({
    mutationFn: (status: Parameters<typeof setMessage>[1]) =>
      setMessage(message.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-messages"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });
  const reply = `mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`;
  return (
    <Card className="gap-3 p-4" data-testid="contact-message">
      <h2 className="wrap-anywhere font-semibold text-lg">{message.subject}</h2>
      <p className="wrap-anywhere text-muted-foreground text-sm">
        {czechTime(message.created_at)}, {message.name}, {message.email}
        {message.user_id && (
          <>
            {", "}
            <Link
              className="text-primary underline underline-offset-2"
              params={{ id: message.user_id }}
              to="/admin/members/$id"
            >
              člen webu
            </Link>
          </>
        )}
      </p>
      <p className="wrap-anywhere whitespace-pre-line">{message.message}</p>
      {move.isError && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(move.error)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <a
          className="inline-flex min-h-11 items-center px-2 text-primary underline underline-offset-2"
          href={reply}
        >
          Odpovědět e-mailem
        </a>
        {message.status !== "responded" && (
          <Button
            disabled={move.isPending}
            onClick={() => move.mutate("responded")}
            type="button"
          >
            Zodpovězeno
          </Button>
        )}
        {message.status === "pending" && (
          <Button
            disabled={move.isPending}
            onClick={() => move.mutate("read")}
            type="button"
            variant="outline"
          >
            Přečteno
          </Button>
        )}
        {message.status !== "pending" && (
          <Button
            disabled={move.isPending}
            onClick={() => move.mutate("pending")}
            type="button"
            variant="outline"
          >
            Vrátit mezi nové
          </Button>
        )}
        <Button
          disabled={move.isPending}
          onClick={() => setAsking(true)}
          type="button"
          variant="destructive"
        >
          Smazat
        </Button>
      </div>
      <ConfirmDialog
        cancelLabel="Zrušit"
        confirmLabel="Smazat"
        description="Zpráva i s adresou odesílatele zmizí natrvalo."
        onConfirm={() => move.mutate("deleted")}
        onOpenChange={setAsking}
        open={asking}
        title="Smazat zprávu?"
        variant="destructive"
      />
    </Card>
  );
}

const MessagesPage: React.FC = () => {
  const [status, setStatus] = useState<Status>("pending");
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["admin-messages", status, page],
    queryFn: () => getMessages(status, page),
  });
  return (
    <AdminPage
      intro="Co lidé poslali přes stránku Kontakt."
      title="Zprávy z webu"
    >
      <div className="mb-6">
        <Choices
          label="Stav"
          names={NAMES}
          onChange={(value) => {
            setStatus(value);
            setPage(0);
          }}
          options={STATUSES}
          value={status}
        />
      </div>
      <ListState empty={query.data?.length === 0} query={query} />
      <div className="space-y-4">
        {query.data?.map((message) => (
          <Message key={`${message.id}-${message.status}`} message={message} />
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

export default MessagesPage;
