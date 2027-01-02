import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { Question } from "@/services/questions/questions-service";
import { countryName } from "@/utils/job-format";

type Post = {
  author_id: string | null;
  author_name: string | null;
  created_at: string;
  edited_at: string | null;
};

/** Who and when; without a name when the profile is not public. */
export function Byline({ post }: { post: Post }) {
  const { t, i18n } = useTranslation(["questions", "translation"]);
  const day = (value: string) =>
    new Date(value).toLocaleDateString(i18n.resolvedLanguage);
  return (
    <p className="text-muted-foreground text-sm">
      {post.author_id && post.author_name ? (
        <Link
          className="relative z-10 underline underline-offset-2"
          params={{ uid: post.author_id }}
          to="/users/$uid"
        >
          {post.author_name}
        </Link>
      ) : (
        t("translation:common.member")
      )}
      {", "}
      {day(post.created_at)}
      {post.edited_at && ` · ${t("edited", { date: day(post.edited_at) })}`}
    </p>
  );
}

export function QuestionFacts({ question }: { question: Question }) {
  const { i18n } = useTranslation("questions");
  const country = countryName(
    question.country_code,
    i18n.resolvedLanguage ?? "en"
  );
  return (
    <>
      <p className="wrap-anywhere text-foreground text-sm">
        {[question.place, country, question.context]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {question.tags.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-sm">
          {question.tags.map((tag) => (
            <li key={tag}>
              <Link
                className="wrap-anywhere relative z-10 inline-flex min-h-8 items-center rounded-full bg-muted px-3 text-foreground hover:bg-muted-strong"
                search={{ q: tag }}
                to="/questions"
              >
                {tag}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Byline post={question} />
    </>
  );
}
