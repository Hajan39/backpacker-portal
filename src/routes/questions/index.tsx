import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import QuestionsPage, {
  type QuestionsSearch,
} from "@/pages/questions/questions-page";
import {
  type QuestionSort,
  SORTS,
} from "@/services/questions/questions-service";
import { requireFeature } from "@/settings/features";

const COUNTRY = /^[A-Z]{2}$/;

export const Route = createFileRoute("/questions/")({
  validateSearch: (search: Record<string, unknown>): QuestionsSearch => {
    const page = Number(search.page);
    const text = search.q === undefined ? "" : String(search.q).slice(0, 100);
    return {
      ...(text && { q: text }),
      ...(COUNTRY.test(String(search.country)) && {
        country: String(search.country),
      }),
      ...(SORTS.slice(1).includes(search.sort as QuestionSort) && {
        sort: search.sort as QuestionSort,
      }),
      ...(Number.isInteger(page) && page > 1 && page < 1000 && { page }),
    };
  },
  beforeLoad: () => requireFeature("questions"),
  component: QuestionsPage,
  errorComponent: RouteErrorComponent,
});
