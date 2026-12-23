import { useTranslation } from "react-i18next";
import { CHECKED_ON, SOURCES, type SourceId } from "./facts";
import { formatDay } from "./format";

/** Where a figure was read and when, shown next to it. */
export const Sources: React.FC<{ ids: SourceId[] }> = ({ ids }) => {
  const { t, i18n } = useTranslation("budget");
  return (
    <span className="block text-slate-600 text-xs">
      {t("source")}{" "}
      {ids.map((id) => (
        <a
          className="mr-2 inline-block py-1 underline"
          href={SOURCES[id].url}
          key={id}
          rel="noopener noreferrer"
          target="_blank"
        >
          {SOURCES[id].title}
        </a>
      ))}
      {t("checked", { date: formatDay(CHECKED_ON, i18n.resolvedLanguage) })}
    </span>
  );
};
