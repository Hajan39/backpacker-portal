import type React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { Message } from "@/types/messages";
import { clock, dayTitle } from "@/utils/message-time";

type MessageBubbleProps = {
  message: Message;
  isMine: boolean;
  /** The first of a day. */
  showDate: boolean;
  /** The same person wrote right before or after it. */
  joinsPrevious: boolean;
  joinsNext: boolean;
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isMine,
  showDate,
  joinsPrevious,
  joinsNext,
}) => {
  const { i18n } = useTranslation();
  const date = message.created_at ? new Date(message.created_at) : new Date();

  return (
    <li className={joinsPrevious ? "mt-0.5" : "mt-3"}>
      {showDate && (
        <p className="mx-auto mb-3 w-fit rounded-full bg-muted px-3 py-1 text-muted-foreground text-xs">
          {dayTitle(date, i18n.resolvedLanguage)}
        </p>
      )}
      <div
        className={cn(
          "flex max-w-[85%] flex-col sm:max-w-[70%]",
          isMine ? "ml-auto items-end" : "items-start"
        )}
      >
        <p
          className={cn(
            "wrap-anywhere whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-base sm:text-sm",
            isMine
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-foreground",
            joinsPrevious && (isMine ? "rounded-tr-md" : "rounded-tl-md"),
            isMine ? "rounded-br-md" : "rounded-bl-md"
          )}
          data-testid="message"
        >
          {message.text}
        </p>
        {!joinsNext && (
          <time
            className="mt-1 px-1 text-muted-foreground text-xs"
            dateTime={date.toISOString()}
          >
            {clock(date, i18n.resolvedLanguage)}
          </time>
        )}
      </div>
    </li>
  );
};
