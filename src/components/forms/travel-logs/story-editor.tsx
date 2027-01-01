import { Heading2, Link2, List } from "lucide-react";
import { type KeyboardEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { StoryText } from "@/components/travel-logs/story-text";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import { Textarea } from "@/components/ui/textarea";
import {
  addLink,
  type Edited,
  HEADING,
  ITEM,
  nextItem,
  toggleMark,
} from "@/utils/story-marks";

const TOOLS = [
  ["heading", Heading2, (now: Edited) => toggleMark(now, HEADING)],
  ["list", List, (now: Edited) => toggleMark(now, ITEM)],
  ["link", Link2, addLink],
] as const;

type StoryEditorProps = {
  id: string;
  title: string;
  lang: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
  onPaste: (letters: number) => void;
};

/** A text with buttons for its few marks, and how readers will see it. */
export function StoryEditor({
  id,
  title,
  lang,
  value,
  maxLength,
  onChange,
  onPaste,
}: StoryEditorProps) {
  const { t } = useTranslation();
  const field = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);

  const edit = (change: (now: Edited) => Edited | null): boolean => {
    const area = field.current;
    const next =
      area &&
      change({
        text: value,
        start: area.selectionStart,
        end: area.selectionEnd,
      });
    if (!next || next.text.length > maxLength) {
      return false;
    }
    // The cursor can be placed only once the new text is in the field.
    flushSync(() => onChange(next.text));
    area.focus();
    area.setSelectionRange(next.start, next.end);
    return true;
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const plainEnter =
      event.key === "Enter" &&
      !(event.shiftKey || event.nativeEvent.isComposing);
    if (plainEnter && edit(nextItem)) {
      event.preventDefault();
    }
  };

  return (
    <div className="space-y-1.5">
      <Label help="story.text" htmlFor={`${id}-content`} required>
        {t("travelLogs.form.story")}
      </Label>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented>
          <SegmentedItem
            aria-pressed={!preview}
            onClick={() => setPreview(false)}
          >
            {t("travelLogs.form.story")}
          </SegmentedItem>
          <SegmentedItem
            aria-pressed={preview}
            onClick={() => setPreview(true)}
          >
            {t("travelLogs.form.preview")}
          </SegmentedItem>
        </Segmented>
        {!preview && (
          <div className="flex gap-1">
            {TOOLS.map(([name, Icon, change]) => (
              <Button
                aria-label={t(`travelLogs.form.tools.${name}`)}
                className="size-11"
                key={name}
                onClick={() => edit(change)}
                size="icon"
                title={t(`travelLogs.form.tools.${name}`)}
                type="button"
                variant="ghost"
              >
                <Icon aria-hidden="true" className="size-5" />
              </Button>
            ))}
          </div>
        )}
      </div>
      {preview ? (
        <div
          className="min-h-72 space-y-4 rounded-lg border border-border p-3 sm:p-4"
          data-testid="story-preview"
        >
          <p className="wrap-anywhere font-semibold text-2xl" lang={lang}>
            {title}
          </p>
          <StoryText lang={lang} text={value} />
        </div>
      ) : (
        <Textarea
          className="field-sizing-content max-h-96 min-h-72 leading-relaxed sm:max-h-144 md:text-base"
          id={`${id}-content`}
          lang={lang}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          onPaste={(event) =>
            onPaste(event.clipboardData.getData("text/plain").length)
          }
          ref={field}
          required
          value={value}
        />
      )}
    </div>
  );
}
