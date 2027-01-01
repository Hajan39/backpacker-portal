import { Plus, X } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { withTyped } from "./form-step";

type WordListProps = {
  label: string;
  /** A key of `help.json`. */
  help?: string;
  placeholder?: string;
  words: string[];
  onChange: (words: string[]) => void;
  /** Not added yet. The form keeps it, so that no step loses it. */
  typed: string;
  onTyped: (typed: string) => void;
};

/** Short words, added one by one: tags, equipment, places. */
export function WordList({
  label,
  help,
  placeholder,
  words,
  onChange,
  typed,
  onTyped,
}: WordListProps) {
  const { t } = useTranslation();
  const id = useId();
  const add = () => {
    if (typed.trim()) {
      onChange(withTyped(words, typed));
      onTyped("");
    }
  };
  return (
    <div className="space-y-2">
      <Label help={help} htmlFor={id}>
        {label}
      </Label>
      <div className="flex gap-2">
        <Input
          id={id}
          onChange={(event) => onTyped(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          value={typed}
        />
        <Button className="gap-2" onClick={add} type="button" variant="outline">
          <Plus aria-hidden="true" className="size-4" />
          {t("common.add", "Add")}
        </Button>
      </div>
      {words.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {words.map((word) => (
            <li
              className="flex items-center rounded-full bg-muted pl-3 text-sm"
              key={word}
            >
              <span className="wrap-anywhere">{word}</span>
              <Button
                aria-label={`${t("common.remove", "Remove")} ${word}`}
                onClick={() => onChange(words.filter((one) => one !== word))}
                size="icon"
                type="button"
                variant="ghost"
              >
                <X className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
