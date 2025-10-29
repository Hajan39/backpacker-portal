import { createLazyFileRoute, useNavigate } from "@tanstack/react-router";
import { CreateTravelLogForm } from "../../components/forms/travel-logs/create-travel-log-form";

function CreateTravelLogPage() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <h1 className="font-bold text-3xl text-gray-900 mb-2">
                        Share Your Travel Story
                    </h1>
                    <p className="text-gray-600">
                        Tell the world about your adventures and experiences
                    </p>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <CreateTravelLogForm
                        onSuccess={() => navigate({ to: "/user/travel-logs" })}
                        onCancel={() => navigate({ to: "/travel-logs" })}
                    />
                </div>
            </div>
        </div>
    );
}

export const Route = createLazyFileRoute("/travel-logs/create")({
    component: CreateTravelLogPage,
});

