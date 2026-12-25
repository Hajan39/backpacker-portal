import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import QuestionPage from "@/pages/questions/question-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/questions/$id")({
  beforeLoad: () => requireFeature("questions"),
  component: QuestionPage,
  errorComponent: RouteErrorComponent,
});
