import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, CircleCheck } from "lucide-react";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import { SECTORS } from "@/components/admin/admin-pages";
import { CONTENT_NAMES } from "@/components/admin/admin-texts";
import { SecondStepReminder } from "@/components/admin/second-step";
import { Card } from "@/components/ui/card";
import {
  CONTENT_TYPES,
  getOverview,
  type MemberFilter,
  type Overview,
} from "@/services/admin/admin-service";

const TASKS = SECTORS.flatMap(({ pages }) => pages).flatMap(
  ({ to, icon, waiting }) => (waiting ? [{ to, icon, ...waiting }] : [])
);
const MEMBERS: [keyof Overview["members"], string, MemberFilter?][] = [
  ["total", "Celkem", "all"],
  ["week", "Noví za 7 dní", "new"],
  ["active", "Přihlášení za 30 dní"],
  ["blocked", "Zablokovaní", "blocked"],
  ["admins", "Správci", "admins"],
];
const LINK =
  "inline-flex min-h-11 items-center text-primary underline underline-offset-2";

/** What waits comes first, the rest only as a way to look there. */
function Tasks({ waiting }: { waiting: Overview["waiting"] }) {
  const countOf = ({ key }: (typeof TASKS)[number]) => waiting[key] ?? 0;
  const open = TASKS.filter((task) => countOf(task) > 0);
  const quiet = TASKS.filter((task) => countOf(task) === 0);
  return (
    <section>
      <h2 className="mb-3 font-semibold text-xl">Čeká na vás</h2>
      <Card className="gap-0 overflow-hidden p-0 sm:p-0">
        {open.length === 0 && (
          <p className="flex items-center gap-3 p-4">
            <CircleCheck aria-hidden="true" className="size-5 text-success" />
            Všechno je vyřízené.
          </p>
        )}
        <ul className="divide-y">
          {open.map((task) => (
            <li key={task.key}>
              <Link
                className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-muted"
                to={task.to}
              >
                <task.icon
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted-foreground"
                />
                <span className="grow font-medium">{task.task}</span>
                <strong
                  className="text-danger text-xl"
                  data-testid={`waiting-${task.key}`}
                >
                  {countOf(task)}
                </strong>
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      {quiet.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-5 text-sm">
          {quiet.map((task) => (
            <li key={task.key}>
              <Link
                className="inline-flex min-h-11 items-center gap-1 text-muted-foreground hover:underline"
                to={task.to}
              >
                {task.task}: <span data-testid={`waiting-${task.key}`}>0</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const OverviewPage: React.FC = () => {
  const query = useQuery({
    queryKey: ["admin-overview"],
    queryFn: getOverview,
  });
  const { data } = query;
  return (
    <AdminPage title="Přehled">
      <SecondStepReminder />
      <ListState empty={false} query={query} />
      {data && (
        <div className="space-y-8">
          <Tasks waiting={data.waiting} />
          <section>
            <h2 className="mb-3 font-semibold text-xl">Členové</h2>
            <Card className="p-4 sm:p-4">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {MEMBERS.map(([key, label, filter]) => (
                  <div key={key}>
                    <dt className="text-muted-foreground text-sm">{label}</dt>
                    <dd className="flex min-h-11 items-center font-semibold text-xl">
                      {filter ? (
                        <Link
                          className={LINK}
                          search={{ filter }}
                          to="/admin/members"
                        >
                          {data.members[key]}
                        </Link>
                      ) : (
                        data.members[key]
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          </section>
          <section>
            <h2 className="mb-3 font-semibold text-xl">Obsah</h2>
            <Card className="overflow-hidden p-0 sm:p-0">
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
                <tbody className="divide-y">
                  {CONTENT_TYPES.map((type) => (
                    <tr key={type}>
                      <th className="px-3 text-left font-normal" scope="row">
                        <Link
                          className={LINK}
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
                        {data.content[type].hidden > 0 ? (
                          <Link
                            className={LINK}
                            search={{ type, state: "hidden" }}
                            to="/admin/content"
                          >
                            {data.content[type].hidden}
                          </Link>
                        ) : (
                          0
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <p className="mt-3 text-muted-foreground text-sm">
              Importované práce na webu: {data.imported_jobs}. Odběratelé
              nabídek e-mailem: {data.newsletter}.
            </p>
          </section>
        </div>
      )}
    </AdminPage>
  );
};

export default OverviewPage;
