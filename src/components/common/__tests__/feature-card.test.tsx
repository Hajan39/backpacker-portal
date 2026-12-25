import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeatureCard, FeatureGrid } from "../feature-card";

describe("FeatureCard", () => {
  it("renders title and description", () => {
    render(
      <FeatureCard
        description="Best feature ever"
        icon={<span data-testid="icon">🌟</span>}
        title="Awesome Feature"
      />
    );
    expect(screen.getByText("Awesome Feature")).toBeInTheDocument();
    expect(screen.getByText("Best feature ever")).toBeInTheDocument();
  });

  it("renders icon", () => {
    render(
      <FeatureCard
        description="desc"
        icon={<span data-testid="icon">🌟</span>}
        title="Title"
      />
    );
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("applies default variant styles", () => {
    render(
      <FeatureCard
        description="desc"
        icon={<span>🌟</span>}
        title="Title"
      />
    );
    const heading = screen.getByText("Title");
    expect(heading.className).toContain("text-xl");
  });

  it("applies compact variant styles", () => {
    render(
      <FeatureCard
        description="desc"
        icon={<span>🌟</span>}
        title="Title"
        variant="compact"
      />
    );
    const heading = screen.getByText("Title");
    expect(heading.className).toContain("text-lg");
  });

  it("applies custom icon colors", () => {
    const { container } = render(
      <FeatureCard
        description="desc"
        icon={<span>🌟</span>}
        iconBgColor="bg-info-soft"
        iconColor="text-primary"
        title="Title"
      />
    );
    const iconWrapper = container.querySelector(".bg-info-soft");
    expect(iconWrapper).toBeTruthy();
    expect(iconWrapper?.className).toContain("text-primary");
  });
});

describe("FeatureGrid", () => {
  const features = [
    {
      icon: <span>🌟</span>,
      title: "Feature 1",
      description: "Description 1",
    },
    {
      icon: <span>🚀</span>,
      title: "Feature 2",
      description: "Description 2",
    },
  ];

  it("renders all features", () => {
    render(<FeatureGrid features={features} />);
    expect(screen.getByText("Feature 1")).toBeInTheDocument();
    expect(screen.getByText("Feature 2")).toBeInTheDocument();
  });

  it("renders title and subtitle when provided", () => {
    render(
      <FeatureGrid
        features={features}
        subtitle="Great things"
        title="Our Features"
      />
    );
    expect(screen.getByText("Our Features")).toBeInTheDocument();
    expect(screen.getByText("Great things")).toBeInTheDocument();
  });

  it("does not render title section when not provided", () => {
    const { container } = render(<FeatureGrid features={features} />);
    expect(container.querySelector("h2")).not.toBeInTheDocument();
  });

  it("renders correct number of feature cards", () => {
    render(<FeatureGrid features={features} />);
    expect(screen.getByText("Description 1")).toBeInTheDocument();
    expect(screen.getByText("Description 2")).toBeInTheDocument();
  });
});
