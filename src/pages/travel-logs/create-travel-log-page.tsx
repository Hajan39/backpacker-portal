import { useNavigate } from "@tanstack/react-router";
import { CreateTravelLogForm } from "@/components/forms/travel-logs/create-travel-log-form";
import { PageLayout } from "@/components/common/page-layout";

const CreateTravelLogPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PageLayout
      title="Share Your Travel Story"
      description="Tell the world about your adventures and experiences"
      maxWidth="lg"
    >
      <div className="bg-white rounded-lg shadow p-6">
        <CreateTravelLogForm
          onSuccess={() => navigate({ to: "/user/travel-logs" })}
          onCancel={() => navigate({ to: "/travel-logs" })}
        />
      </div>
    </PageLayout>
  );
};

export default CreateTravelLogPage;

