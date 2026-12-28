import { fireEvent, render, screen } from "@testing-library/react";
import { Briefcase } from "lucide-react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";

vi.mock("@/components/layouts/page-layout", () => ({
  PageLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

import { MyItemsPageLayout } from "../my-items-page-layout";

const show = (error: string | null, onRetry = vi.fn()) => {
  render(
    <MyItemsPageLayout
      createLabel="Add"
      description=""
      emptyDescription="You have none yet"
      emptyIcon={Briefcase}
      emptyTitle="No offers"
      error={error}
      isEmpty
      isLoading={false}
      onCreateClick={vi.fn()}
      onRetry={onRetry}
      title="My offers"
    >
      <p>rows</p>
    </MyItemsPageLayout>
  );
  return onRetry;
};

it("does not claim there is nothing when loading failed", () => {
  const onRetry = show("Could not load");
  expect(screen.getByRole("alert")).toHaveTextContent("Could not load");
  expect(screen.queryByText("No offers")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "common.retry" }));
  expect(onRetry).toHaveBeenCalledOnce();
});

it("says when there is nothing", () => {
  show(null);
  expect(screen.getByText("No offers")).toBeInTheDocument();
});
