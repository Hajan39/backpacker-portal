import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import { CONTENT_NAMES } from "@/components/admin/admin-texts";
import { SecondStepReminder } from "@/components/admin/second-step";
import { Card } from "@/components/ui/card";
import {
  CONTENT_TYPES,
  getOverview,
  type Overview,
} from "@/services/admin/admin-service";

const WAITING: [keyof Overview["waiting"], string, string][] = [
  ["posts", "Příspěvky ke schválení", "/admin/approvals"],
  ["reports", "Nahlášení k vyřízení", "/admin/reports"],
  ["messages", "Nové zprávy z webu", "/admin/messages"],
  ["employer_reviews", "Recenze firem ke schválení", "/admin/employer-reviews"],
  ["employer_checks", "Firmy k ověření", "/admin/employer-checks"],
  ["feedback", "Nová zpětná vazba", "/admin/feedback"],
  ["payments", "Platby s potížemi", "/admin/boosts"],
];
const MEMBERS: [keyof Overview["members"], string][] = [
  ["total", "Celkem"],
  ["week", "Noví za 7 dní"],
  ["active", "Přihlášení za 30 dní"],
  ["blocked", "Zablokovaní"],
  ["admins", "Správci"],
];

const OverviewPage: React.FC = () => {
  const query = useQuery({
    queryKey: ["admin-overview"],
    queryFn: getOverview,
  });
  const { data } = query;
  return (
    <AdminPage title="Administrace">
      <SecondStepReminder />
      <ListState empty={false} query={query} />
      {data && (
        <div className="space-y-10">
          <section>
            <h2 className="mb-4 font-semibold text-xl">Čeká na vás</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {WAITING.map(([key, label, to]) => (
                <li key={key}>
                  <Link
                    className="flex min-h-20 items-center justify-between gap-3 rounded-xl border bg-card p-4 hover:border-primary"
                    to={to}
                  >
                    <span>{label}</span>
                    <strong
                      className={`text-2xl ${data.waiting[key] ? "text-danger" : "text-success"}`}
                      data-testid={`waiting-${key}`}
                    >
                      {data.waiting[key]}
                    </strong>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="mb-4 font-semibold text-xl">Členové</h2>
            <Card className="p-4">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {MEMBERS.map(([key, label]) => (
                  <div key={key}>
                    <dt className="text-muted-foreground text-sm">{label}</dt>
                    <dd className="font-semibold text-xl">
                      {data.members[key]}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          </section>
          <section>
            <h2 className="mb-4 font-semibold text-xl">Obsah</h2>
            <Card className="overflow-x-auto p-0 max-sm:p-0">
              <table className="w-full text-sm">
                <thead className="border-b text-left text-muted-foreground">
                  <tr>
                    <th className="p-3 font-medium" scope="col">
                      Druh
                    </th>
                    <th className="p-3 text-right font-medium" scope="col">
                      Na webu
                    </th>
                    <th className="p-3 text-right font-medium" scope="col">
                      Za 7 dní
                    </th>
                    <th className="p-3 text-right font-medium" scope="col">
                      Skryté
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {CONTENT_TYPES.map((type) => (
                    <tr className="border-b last:border-0" key={type}>
                      <th className="px-3 text-left font-normal" scope="row">
                        <Link
                          className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
                          search={{ type }}
                          to="/admin/content"
                        >
                          {CONTENT_NAMES[type]}
                        </Link>
                      </th>
                      <td className="px-3 text-right">
                        {data.content[type].live}
                      </td>
                      <td className="px-3 text-right">
                        {data.content[type].week}
                      </td>
                      <td className="px-3 text-right">
                        {data.content[type].hidden}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <p className="mt-3 text-sm">
              Importovaných prací na webu: {data.imported_jobs}. Odběratelů
              e-mailu s nabídkami: {data.newsletter}.
            </p>
          </section>
        </div>
      )}
    </AdminPage>
  );
};

export default OverviewPage;
