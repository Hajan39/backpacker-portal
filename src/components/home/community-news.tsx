import { useQuery } from "@tanstack/react-query";
import { BookOpen, Lightbulb, MessageCircleQuestion } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { getCommunityNews } from "@/services/community/community-news";

const ICONS = {
  tip: Lightbulb,
  question: MessageCircleQuestion,
  story: BookOpen,
};

/** What members wrote lately. Left out until there is enough to show. */
export function CommunityNews() {
  const { t, i18n } = useTranslation();
  const { data = [] } = useQuery({
    queryKey: ["community", "news"],
    queryFn: getCommunityNews,
    staleTime: 1000 * 60 * 5,
  });
  if (data.length === 0) {
    return null;
  }
  return (
    <section
      aria-labelledby="home-community"
      className="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8"
    >
      <Card className="gap-3 p-4 sm:p-6">
        <h2
          className="font-semibold text-foreground text-lg"
          id="home-community"
        >
          {t("homepage.community.title")}
        </h2>
        <ul className="divide-y divide-border">
          {data.map(({ id, kind, text, createdAt, href }) => {
            const Icon = ICONS[kind];
            return (
              <li key={id}>
                <a
                  className="group flex min-h-11 items-start gap-3 py-3"
                  href={href}
                >
                  <Icon
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-primary"
                  />
                  <span className="min-w-0">
                    <span className="wrap-anywhere line-clamp-2 font-medium text-foreground group-hover:underline">
                      {text}
                    </span>
                    <span className="block text-muted-foreground text-sm">
                      {t(`homepage.community.${kind}`)}
                      {" · "}
                      {new Date(createdAt).toLocaleDateString(
                        i18n.resolvedLanguage
                      )}
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}
