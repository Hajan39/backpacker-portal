import { AdminPage } from "@/components/admin/admin-page";
import { HistoryList } from "@/components/admin/history-list";

const LogPage: React.FC = () => (
  <AdminPage title="Záznam zásahů">
    <HistoryList />
  </AdminPage>
);

export default LogPage;
