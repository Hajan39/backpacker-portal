import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import type { ApplicationWithDetails } from "@/types/jobs";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { resolvedLanguage: "en" },
  }),
}));

import { ApplicationCard } from "./application-card";

afterEach(cleanup);

it.each([
  ["2026-02-01T00:00:00Z", 1],
  [null, 0],
])("says when the advert was taken down: %s", (closed_at, times) => {
  render(
    <ApplicationCard
      application={
        {
          id: "1",
          job_id: "2",
          status: "ACCEPTED",
          created_at: "2026-01-01T00:00:00Z",
          job: {
            id: "2",
            title: "Apple picker",
            company: "Hill Orchard",
            location: "Nelson",
            closed_at,
          },
        } as ApplicationWithDetails
      }
      showJob
    />
  );
  expect(screen.queryAllByText("jobs.detail.expired")).toHaveLength(times);
});
