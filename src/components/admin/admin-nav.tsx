import { Link } from "@tanstack/react-router";

/** Between the pages of the moderators. English only, like all of them. */
export const AdminNav = () => (
  <nav aria-label="Moderation" className="mb-6 flex flex-wrap gap-x-6">
    {(
      [
        ["/admin/setup", "Setup"],
        ["/admin/reports", "Reports"],
        ["/admin/employer-checks", "Employers"],
        ["/admin/employer-reviews", "Employer reviews"],
        ["/admin/boosts", "Promoted adverts"],
        ["/admin/imports", "Imported jobs"],
      ] as const
    ).map(([to, label]) => (
      <Link
        activeProps={{ className: "font-semibold no-underline" }}
        className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
        key={to}
        to={to}
      >
        {label}
      </Link>
    ))}
  </nav>
);
