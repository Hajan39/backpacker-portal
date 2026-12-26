import { AdminPage } from "@/components/admin/admin-page";
import { HistoryList } from "@/components/admin/history-list";

const LogPage: React.FC = () => (
  <AdminPage
    intro="Každý zásah správců. Záznam nejde upravit ani smazat a po třech letech zmizí sám."
    title="Záznam zásahů"
  >
    <HistoryList />
  </AdminPage>
);

export default LogPage;
