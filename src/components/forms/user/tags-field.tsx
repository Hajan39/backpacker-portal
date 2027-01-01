import { X } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TAG_MAX_LENGTH } from "@/utils/sanitization";

type TagsFieldProps = {
  label: string;
  /** A key of `help.json`. */
  help?: string;
  placeholder: string;
  value: string[];
  onChange: (value: string[]) => void;
  /** Not added yet. The form adds it when it is sent, with `withTag`. */
  typed: string;
  onTyped: (typed: string) => void;
};

/** What is there and what was typed, each once. */
export const withTag = (tags: string[], typed: string): string[] => [
  ...new Set([
    ...tags,
    ...typed
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean),
  ]),
];

/**
 * Short words, each added by Enter, a comma or the button. Not by leaving the
 * field: the page would move and the tap on what is below would miss.
 */
export function TagsField({
  label,
  help,
  placeholder,
  value,
  onChange,
  typed,
  onTyped,
}: TagsFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const add = () => {
    onChange(withTag(value, typed));
    onTyped("");
  };
  return (
    <div className="space-y-2">
      <Label help={help} htmlFor={id}>
        {label}
      </Label>
      <div className="flex gap-2">
        <Input
          id={id}
          maxLength={TAG_MAX_LENGTH}
          onChange={(event) => onTyped(event.target.value)}
          onKeyDown={(event) => {
            const composing = event.nativeEvent.isComposing;
            if (["Enter", ","].includes(event.key) && typed && !composing) {
              event.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          value={typed}
        />
        <Button onClick={add} type="button" variant="outline">
          {t("common.add")}
        </Button>
      </div>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((tag) => (
            <li className="min-w-0" key={tag}>
              <Button
                aria-label={`${t("common.remove")}: ${tag}`}
                className="max-w-full"
                onClick={() => onChange(value.filter((other) => other !== tag))}
                size="sm"
                type="button"
                variant="outline"
              >
                <span className="truncate">{tag}</span>
                <X aria-hidden="true" className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
