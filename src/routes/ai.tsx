import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import AiPage from "@/pages/ai/ai-page";

export const Route = createFileRoute("/ai")({
  component: AiPage,
  errorComponent: RouteErrorComponent,
});
