import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  AdminPage,
  Choices,
  ListState,
  Pager,
} from "@/components/admin/admin-page";
import { czechDate } from "@/components/admin/admin-texts";
import { fieldClass } from "@/components/admin/reason-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

const MembersPage: React.FC = () => {
  const [filter, setFilter] = useState<MemberFilter>("all");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["admin-members", search, filter, page],
    queryFn: () => findMembers(search, filter, page),
  });
  const total = query.data?.[0]?.total ?? 0;
  return (
    <AdminPage title="Členové">
      <div className="mb-6 space-y-4">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(typed.trim());
            setPage(0);
          }}
        >
          <label className="block min-w-0 grow text-sm sm:max-w-md">
            <span className="font-medium">
              Jméno nebo celá e-mailová adresa
            </span>
            <input
              className={`${fieldClass} h-11`}
              maxLength={200}
              onChange={(event) => setTyped(event.target.value)}
              type="search"
              value={typed}
            />
          </label>
          <Button type="submit" variant="outline">
            Hledat
          </Button>
        </form>
        <Choices
          label="Kteří členové"
          names={FILTERS}
          onChange={(value) => {
            setFilter(value);
            setPage(0);
          }}
          options={MEMBER_FILTERS}
          value={filter}
        />
      </div>
      {total > 0 && (
        <p className="mb-3 text-muted-foreground text-sm">Celkem {total}</p>
      )}
      <ListState empty={query.data?.length === 0} query={query} />
      <ul className="divide-y rounded-xl border bg-card empty:hidden">
        {query.data?.map((member) => (
          <li key={member.id}>
            <Link
              className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-muted"
              data-testid="admin-member"
              params={{ id: member.id }}
              to="/admin/members/$id"
            >
              <span className="wrap-anywhere min-w-0 grow font-medium">
                {member.name}
              </span>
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
              <span className="w-full text-muted-foreground text-sm">
                Registrace {czechDate(member.created_at)}, naposledy přihlášení{" "}
                {czechDate(member.last_login)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager onChange={setPage} page={page} size={PAGE} total={total} />
    </AdminPage>
  );
};

export default MembersPage;
