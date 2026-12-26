import { SendHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

const hasKeyboard = () => window.matchMedia("(pointer: fine)").matches;

/** Grows with the text. Enter sends where there is a real keyboard. */
export function MessageComposer({
  text,
  onChange,
  onSend,
}: {
  text: string;
  onChange: (text: string) => void;
  onSend: () => void;
}) {
  const { t } = useTranslation();
  return (
    <form
      className="flex items-end gap-2"
      data-message-composer
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <textarea
        aria-label={t("messages.inputLabel", "Type a message")}
        className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-3xl border border-input bg-background px-4 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        enterKeyHint={hasKeyboard() ? "send" : "enter"}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            // Enter also confirms a word written in Japanese or Chinese.
            !event.nativeEvent.isComposing &&
            hasKeyboard()
          ) {
            event.preventDefault();
            onSend();
          }
        }}
        placeholder={t("messages.inputPlaceholder", "Write a message...")}
        rows={1}
        value={text}
      />
      <Button
        aria-label={t("messages.send", "Send")}
        className="size-11 shrink-0 rounded-full"
        disabled={!text.trim()}
        size="icon"
        type="submit"
      >
        <SendHorizontal aria-hidden="true" className="size-5" />
      </Button>
    </form>
  );
}
