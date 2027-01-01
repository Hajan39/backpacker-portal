import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { getHistory } from "@/services/admin/admin-service";
import { ListState, Pager } from "./admin-page";
import { AdminCell, AdminRow, AdminTable } from "./admin-table";
import { czechTime } from "./admin-texts";

const PAGE = 50;
const WHOM = "Koho se týká";
const HEAD = ["Kdy", "Co", WHOM, "Správce"];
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
  import_deleted: "Záznam o importu smazán",
  import_taken: "Práce ručně importována",
  seo_ignored: "Nález pro vyhledávače odložen",
  seo_restored: "Nález pro vyhledávače vrácen",
  faq_saved: "Častý dotaz uložen",
  faq_published: "Častý dotaz zveřejněn",
  faq_hidden: "Častý dotaz skryt",
  faq_deleted: "Častý dotaz smazán",
  faq_moved: "Častý dotaz přesunut",
  job_promoted: "Práce zvýrazněna",
  job_promotion_ended: "Zvýraznění práce ukončeno",
  ad_saved: "Reklama uložena",
  ad_published: "Reklama zveřejněna",
  ad_hidden: "Reklama skryta",
  ad_deleted: "Reklama smazána",
  boost_price_saved: "Cena zvýraznění uložena",
  boost_discount_added: "Sleva přidána",
  boost_discount_ended: "Sleva ukončena",
  mail_saved: "Text e-mailu uložen",
  mail_test: "Zkušební e-mail",
};

/** What was done, by whom and why. Nobody can change it. */
export function HistoryList({ member }: { member?: string }) {
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["admin-history", member, page],
    queryFn: () => getHistory(page, member),
  });
  const total = query.data?.[0]?.total ?? 0;
  return (
    <>
      <ListState empty={query.data?.length === 0} query={query} />
      {total > 0 && (
        <AdminTable
          head={member ? HEAD.filter((name) => name !== WHOM) : HEAD}
          label="Záznam zásahů"
        >
          {query.data?.map((entry) => (
            <AdminRow key={entry.id}>
              <AdminCell className="text-muted-foreground lg:whitespace-nowrap">
                {czechTime(entry.created_at)}
              </AdminCell>
              <AdminCell>
                <p>
                  <strong>{ACTIONS[entry.action] ?? entry.action}</strong>
                  {entry.title && `: ${entry.title}`}
                </p>
                {entry.note && (
                  <p className="whitespace-pre-line text-muted-foreground">
                    {entry.note}
                  </p>
                )}
              </AdminCell>
              {!member && (
                <AdminCell label={entry.member_id ? WHOM : undefined}>
                  {entry.member_id && (
                    <Link
                      className="text-primary underline underline-offset-2"
                      params={{ id: entry.member_id }}
                      to="/admin/members/$id"
                    >
                      {entry.member_name}
                    </Link>
                  )}
                </AdminCell>
              )}
              <AdminCell label="Správce">
                {entry.actor_name ??
                  (entry.actor_id ? "bývalý správce" : "automaticky")}
              </AdminCell>
            </AdminRow>
          ))}
        </AdminTable>
      )}
      <Pager onChange={setPage} page={page} size={PAGE} total={total} />
    </>
  );
}
