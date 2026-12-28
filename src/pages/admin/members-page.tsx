import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  AdminPage,
  Choices,
  ListState,
  Pager,
  SearchForm,
} from "@/components/admin/admin-page";
import {
  AdminCell,
  AdminRow,
  AdminTable,
} from "@/components/admin/admin-table";
import { czechDate } from "@/components/admin/admin-texts";
import { Badge } from "@/components/ui/badge";
import {
  findMembers,
  MEMBER_FILTERS,
  type MemberFilter,
} from "@/services/admin/admin-service";

const FILTERS: Record<MemberFilter, string> = {
  all: "Všichni",
  new: "Noví za 7 dní",
  reported: "Nahlášení",
  blocked: "Zablokovaní",
  admins: "Správci",
};
const PAGE = 25;

type MembersPageProps = {
  filter: MemberFilter;
  onFilter: (filter: MemberFilter) => void;
};

const MembersPage: React.FC<MembersPageProps> = ({ filter, onFilter }) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["admin-members", search, filter, page],
    queryFn: () => findMembers(search, filter, page),
  });
  const total = query.data?.[0]?.total ?? 0;
  return (
    <AdminPage
      filters={
        <>
          <SearchForm
            label="Jméno nebo celá e-mailová adresa"
            maxLength={200}
            onSearch={(text) => {
              setSearch(text);
              setPage(0);
            }}
          />
          <Choices
            label="Kteří členové"
            names={FILTERS}
            onChange={(value) => {
              onFilter(value);
              setPage(0);
            }}
            options={MEMBER_FILTERS}
            value={filter}
          />
        </>
      }
      title="Členové"
    >
      {total > 0 && (
        <p className="mb-3 text-muted-foreground text-sm">Celkem {total}</p>
      )}
      <ListState empty={query.data?.length === 0} query={query} />
      {total > 0 && (
        <AdminTable
          head={["Jméno", "Stav", "Registrace", "Poslední přihlášení"]}
          label="Členové"
        >
          {query.data?.map((member) => (
            <AdminRow key={member.id}>
              <AdminCell>
                <Link
                  className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2 lg:min-h-0"
                  data-testid="admin-member"
                  params={{ id: member.id }}
                  to="/admin/members/$id"
                >
                  {member.name}
                </Link>
              </AdminCell>
              <AdminCell className="space-x-1">
                {member.role === "ADMIN" && (
                  <Badge className="bg-info-soft text-info">Správce</Badge>
                )}
                {member.blocked && (
                  <Badge className="bg-danger-soft text-danger">
                    {member.blocked_until
                      ? `Blokace do ${czechDate(member.blocked_until)}`
                      : "Zablokovaný účet"}
                  </Badge>
                )}
                {member.open_reports > 0 && (
                  <Badge className="bg-warning-soft text-warning">
                    Nahlášení: {member.open_reports}
                  </Badge>
                )}
              </AdminCell>
              <AdminCell label="Registrace">
                {czechDate(member.created_at)}
              </AdminCell>
              <AdminCell label="Poslední přihlášení">
                {czechDate(member.last_login)}
              </AdminCell>
            </AdminRow>
          ))}
        </AdminTable>
      )}
      <Pager onChange={setPage} page={page} size={PAGE} total={total} />
    </AdminPage>
  );
};

export default MembersPage;
