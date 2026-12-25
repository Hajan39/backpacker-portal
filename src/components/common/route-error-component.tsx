import { useRouter } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

type RouteErrorComponentProps = {
  error: unknown;
  reset?: () => void;
};

export function RouteErrorComponent({ error }: RouteErrorComponentProps) {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <div className="flex min-h-[400px] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-lg">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-danger-soft">
            <svg
              className="h-8 w-8 text-danger"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <title>{t("ui.errorIcon", "Error Icon")}</title>
              <path
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
              />
            </svg>
          </div>

          <h1 className="mb-2 font-semibold text-foreground text-xl">
            {t("error.somethingWentWrong", "Something went wrong")}
          </h1>

          <p className="mb-4 text-muted-foreground">
            {t(
              "error.route.message",
              "Sorry, an unexpected error occurred on this page."
            )}
          </p>

          {import.meta.env.DEV && (
            <details className="mb-4 text-left">
              <summary className="mb-2 cursor-pointer text-danger text-sm hover:text-danger">
                {t(
                  "error.boundary.detailsTitle",
                  "Error Details (Development)"
                )}
              </summary>
              <div className="overflow-auto rounded bg-muted p-3 font-mono text-foreground text-xs">
                {String(error)}
              </div>
            </details>
          )}

          <div className="flex justify-center gap-3">
            <button
              className="rounded-md bg-primary px-4 py-2 text-white transition-colors hover:bg-primary-hover"
              onClick={() => window.location.reload()}
              type="button"
            >
              {t("error.boundary.tryAgainButton", "Try Again")}
            </button>

            <button
              className="rounded-md bg-muted-strong px-4 py-2 text-foreground transition-colors hover:bg-muted-strong"
              onClick={() => router.navigate({ to: "/" })}
              type="button"
            >
              {t("error.goHome", "Go Home")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RouteErrorComponent;
