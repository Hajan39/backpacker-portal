import { useNavigate } from "@tanstack/react-router";
import { PageLayout } from "@/components/common/page-layout";
import { CreateTravelLogForm } from "@/components/forms/travel-logs/create-travel-log-form";

const CreateTravelLogPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PageLayout
      description="Tell the world about your adventures and experiences"
      maxWidth="lg"
      title="Share Your Travel Story"
    >
      <div className="rounded-lg bg-white p-6 shadow">
        <CreateTravelLogForm
          onCancel={() => navigate({ to: "/travel-logs" })}
          onSuccess={() => navigate({ to: "/user/travel-logs" })}
        />
      </div>
    </PageLayout>
  );
};

export default CreateTravelLogPage;
