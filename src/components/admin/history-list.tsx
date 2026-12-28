import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { getHistory } from "@/services/admin/admin-service";
import { ListState, Pager } from "./admin-page";
import { czechTime } from "./admin-texts";

const PAGE = 50;
const ACTIONS: Record<string, string> = {
  blocked: "Účet zablokován",
  block_kept: "Blokace přešla na nový účet se stejnou adresou",
  unblocked: "Účet odblokován",
  role_changed: "Změna práv",
  profile_cleaned: "Vyčištěný profil",
  hidden: "Skryto",
  photos_removed: "Smazané fotky",
  restored: "Vráceno na web",
  post_approved: "Schváleno k zveřejnění",
  post_returned: "Vráceno autorovi",
  report_open: "Nahlášení znovu otevřeno",
  report_escalated: "Nahlášení odloženo k rozhodnutí",
  report_resolved: "Nahlášení vyřízeno",
  report_dismissed: "Nahlášení zamítnuto",
  employer_approved: "Firma ověřena",
  employer_rejected: "Ověření firmy zamítnuto",
  employer_revoked: "Ověření firmy odebráno",
  review_approved: "Recenze firmy schválena",
  review_rejected: "Recenze firmy zamítnuta",
  message_pending: "Zpráva vrácena mezi nové",
  message_read: "Zpráva přečtena",
  message_responded: "Zpráva zodpovězena",
  message_deleted: "Zpráva smazána",
  feedback_status: "Stav zpětné vazby",
};

/** What was done, by whom and why. Nobody can change it. */
export function HistoryList({ member }: { member?: string }) {
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["admin-history", member, page],
    queryFn: () => getHistory(page, member),
  });
  return (
    <>
      <ListState empty={query.data?.length === 0} query={query} />
      <ol className="divide-y rounded-xl border bg-card empty:hidden">
        {query.data?.map((entry) => (
          <li className="space-y-1 p-4 text-sm" key={entry.id}>
            <p className="wrap-anywhere">
              <strong>{ACTIONS[entry.action] ?? entry.action}</strong>
              {entry.title && `: ${entry.title}`}
            </p>
            {entry.note && (
              <p className="wrap-anywhere whitespace-pre-line">{entry.note}</p>
            )}
            <p className="text-muted-foreground">
              {czechTime(entry.created_at)},{" "}
              {entry.actor_name ??
                (entry.actor_id ? "bývalý správce" : "automaticky")}
              {entry.member_id && !member && (
                <>
                  {", týká se: "}
                  <Link
                    className="text-primary underline underline-offset-2"
                    params={{ id: entry.member_id }}
                    to="/admin/members/$id"
                  >
                    {entry.member_name}
                  </Link>
                </>
              )}
            </p>
          </li>
        ))}
      </ol>
      <Pager
        onChange={setPage}
        page={page}
        size={PAGE}
        total={query.data?.[0]?.total ?? 0}
      />
    </>
  );
}
