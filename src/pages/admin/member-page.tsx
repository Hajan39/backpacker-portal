import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import {
  CONTENT_NAMES,
  czechDate,
  czechTime,
} from "@/components/admin/admin-texts";
import { ContentList } from "@/components/admin/content-list";
import { HistoryList } from "@/components/admin/history-list";
import { MemberActions } from "@/components/admin/member-actions";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  type ContentType,
  countedContent,
  getMember,
  type MemberDetail,
} from "@/services/admin/admin-service";

function Facts({ member }: { member: MemberDetail }) {
  const facts: [string, string][] = [
    [
      "E-mail",
      `${member.email ?? "chybí"}${member.email_confirmed ? "" : " (nepotvrzený)"}`,
    ],
    ["Registrace", czechDate(member.created_at)],
    [
      "Naposledy přihlášení",
      member.last_login ? czechTime(member.last_login) : "nikdy",
    ],
    ["Práva", member.role === "ADMIN" ? "Správce" : "Člen"],
    ["Profil", member.visible ? "Vidí ho ostatní" : "Skrytý před ostatními"],
    [
      "Nahlášení jiných na něj",
      `${member.reports.total}, z toho otevřených ${member.reports.open}`,
    ],
    ["Sám nahlásil", String(member.reports_sent)],
    ["Rozjednané obchody a zapůjčení", String(member.open_deals)],
  ];
  return (
    <Card className="gap-4 p-4">
      <div className="flex items-start gap-4">
        {member.picture && (
          <img
            alt=""
            className="size-16 shrink-0 rounded-full object-cover"
            height={64}
            referrerPolicy="no-referrer"
            src={member.picture}
            width={64}
          />
        )}
        <div className="wrap-anywhere min-w-0">
          <h2 className="font-semibold text-xl">{member.name}</h2>
          {member.location && <p className="text-sm">{member.location}</p>}
          <Link
            className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
            params={{ uid: member.id }}
            to="/users/$uid"
          >
            Profil na webu
          </Link>
        </div>
      </div>
      {member.bio && (
        <p className="wrap-anywhere whitespace-pre-line text-sm">
          {member.bio}
        </p>
      )}
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function MemberContent({ member }: { member: MemberDetail }) {
  const kinds = countedContent(member.content).filter(
    ({ counts }) => counts.total > 0
  );
  const [picked, setPicked] = useState<ContentType | null>(null);
  const type = picked ?? kinds[0]?.type;
  return (
    <section className="space-y-4">
      <h2 className="font-semibold text-xl">Co zveřejnil</h2>
      {type ? (
        <>
          <NativeSelect
            aria-label="Druh obsahu"
            className="sm:w-80"
            onChange={(event) => setPicked(event.target.value as ContentType)}
            value={type}
          >
            {kinds.map(({ type: kind, counts }) => (
              <option key={kind} value={kind}>
                {CONTENT_NAMES[kind]} ({counts.total})
              </option>
            ))}
          </NativeSelect>
          <ContentList member={member.id} state="all" type={type} />
        </>
      ) : (
        <p className="text-muted-foreground">Zatím nic.</p>
      )}
    </section>
  );
}

const MemberPage: React.FC<{ id: string }> = ({ id }) => {
  const { currentUser } = useAuth();
  const query = useQuery({
    queryKey: ["admin-member", id],
    queryFn: () => getMember(id),
    retry: false,
  });
  return (
    <AdminPage title="Člen">
      <ListState empty={false} query={query} />
      {query.data && (
        <div className="space-y-8">
          <Facts member={query.data} />
          {currentUser?.id === id ? (
            <p>Tohle je váš účet. Ten tady měnit nejde.</p>
          ) : (
            <MemberActions member={query.data} />
          )}
          <MemberContent member={query.data} />
          <section className="space-y-4">
            <h2 className="font-semibold text-xl">Zásahy správců</h2>
            <HistoryList member={id} />
          </section>
        </div>
      )}
    </AdminPage>
  );
};

export default MemberPage;
