import { Link, useParams } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AdSlot } from "@/components/ads/ad-slot";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Notice } from "@/components/common/notice";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { themeOf } from "@/services/ads/ads-service";
import {
  findGuide,
  guideAlternates,
  guideDay,
  guidePath,
  guideSources,
  LABELS,
  SOURCES,
} from "../../../api/_guides";
import { GuideBlock, Inline, LINK, Refs } from "./guide-blocks";
import { GuideTips } from "./guide-tips";
import { OwnBook } from "./own-book";
import { useGuideText } from "./use-guide-text";

/** By the end of the address, for adverts that belong to one country. */
const COUNTRIES = [
  ["-australia", "AU"],
  ["-new-zealand", "NZ"],
  ["-canada", "CA"],
  ["-united-kingdom", "GB"],
  ["-ireland", "IE"],
  ["-japan", "JP"],
] as const;
const H2 = "border-border border-t pt-6 font-bold text-2xl text-foreground";

const GuidePage: React.FC = () => {
  const { slug = "", lang } = useParams({ strict: false });
  const { text, language, loading } = useGuideText(lang, slug);
  const { t } = useTranslation("questions");
  const alternates = useMemo(() => guideAlternates(slug), [slug]);
  const guide = findGuide(slug);
  // The browser looked for the place before the texts were there.
  useEffect(() => {
    const { hash } = window.location;
    if (!loading && hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [loading]);
  if (!guide) {
    return null;
  }
  if (loading) {
    return (
      <PageLayout maxWidth="lg">
        <LoadingSpinner />
      </PageLayout>
    );
  }
  const order = guideSources(guide);
  const date = guideDay(guide.updated, language);
  const source = text(LABELS.source);
  const contents = [
    ...guide.sections.map(({ id, heading }) => [id, text(heading)]),
    ...(guide.faq.length ? [["faq", text(LABELS.questions)]] : []),
    ["tips", t("tips.title")],
    ...(guide.jobs.length ? [["job-lists", text(LABELS.jobs)]] : []),
    ["sources", text(LABELS.sources)],
  ];
  const block = { order, source, text };
  const country = COUNTRIES.find(([name]) => slug.endsWith(name))?.[1];

  return (
    <PageLayout maxWidth="lg" title={text(guide.title)}>
      <SEOHead
        alternates={alternates}
        description={text(guide.description)}
        ogType="article"
        title={text(guide.title)}
      />
      <article className="wrap-anywhere space-y-6 text-foreground leading-relaxed [&_[id]]:scroll-mt-24">
        <p className="text-muted-foreground text-sm">
          <Link className={LINK} to={guidePath(language)}>
            {text(LABELS.all)}
          </Link>{" "}
          · {text(LABELS.updated, { date })}
        </p>
        <Notice className="space-y-4">
          {guide.answer.map((b, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the text is fixed.
            <GuideBlock block={b} key={i} {...block} />
          ))}
        </Notice>
        <nav
          aria-label={text(LABELS.onThisPage)}
          className="rounded-xl border border-border bg-card p-5"
        >
          <strong>{text(LABELS.onThisPage)}</strong>
          <ul className="mt-2 gap-x-8 sm:columns-2">
            {contents.map(([id, heading]) => (
              <li key={id}>
                <a
                  className="inline-flex min-h-11 items-center text-primary underline underline-offset-2 sm:min-h-8"
                  href={`#${id}`}
                >
                  {heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {guide.sections.map((section) => (
          <section className="space-y-4" id={section.id} key={section.id}>
            <h2 className={H2}>{text(section.heading)}</h2>
            {section.blocks.map((b, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the text is fixed.
              <GuideBlock block={b} key={i} {...block} />
            ))}
          </section>
        ))}
        {guide.faq.length > 0 && (
          <section className="space-y-4" id="faq">
            <h2 className={H2}>{text(LABELS.questions)}</h2>
            {guide.faq.map(({ q, a, src }) => (
              <div key={q}>
                <h3 className="mb-1 font-semibold text-lg">{text(q)}</h3>
                <p>
                  <Inline>{text(a)}</Inline>
                  <Refs label={source} order={order} src={src} />
                </p>
              </div>
            ))}
          </section>
        )}
        <AdSlot category={themeOf(slug)} country={country} place="guides" />
        <section className="space-y-4" id="tips">
          <h2 className={H2}>{t("tips.title")}</h2>
          <GuideTips path={guidePath(language, slug)} slug={slug} />
        </section>
        {guide.jobs.length > 0 && (
          <section className="space-y-4" id="job-lists">
            <h2 className={H2}>{text(LABELS.jobs)}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {guide.jobs.map(({ href, label }) => (
                <li key={href}>
                  <a
                    className="flex h-full min-h-11 items-center rounded-lg border border-border bg-card px-4 py-3 font-semibold text-primary hover:border-primary"
                    href={href}
                  >
                    {text(label)}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="space-y-4" id="sources">
          <h2 className={H2}>{text(LABELS.sources)}</h2>
          <p>
            {order.length
              ? text(LABELS.sourcesIntro, { date })
              : text(LABELS.noSources)}
          </p>
          {/* The names of the official pages stay as they are. */}
          <ol className="list-decimal space-y-1.5 pl-6 text-sm" lang="en">
            {order.map((id, i) => (
              <li id={`src-${i + 1}`} key={id}>
                <a
                  className={LINK}
                  href={SOURCES[id].url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {SOURCES[id].title}
                </a>
              </li>
            ))}
          </ol>
        </section>
        <OwnBook language={language} />
        <p className="text-muted-foreground text-sm">
          {text(LABELS.disclaimer)}
        </p>
      </article>
    </PageLayout>
  );
};

export default GuidePage;
