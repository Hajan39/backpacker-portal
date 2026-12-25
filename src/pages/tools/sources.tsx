import { useTranslation } from "react-i18next";
import { checkedOn, SOURCES, type SourceId } from "./facts";
import { formatDay } from "./format";

/** Where a figure was read and when, shown next to it. */
export const Sources: React.FC<{ ids: SourceId[] }> = ({ ids }) => {
  const { t, i18n } = useTranslation("budget");
  return (
    <span className="block text-muted-foreground text-xs">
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
      {t("checked", {
        date: formatDay(ids.map(checkedOn).sort()[0], i18n.resolvedLanguage),
      })}
    </span>
  );
};
