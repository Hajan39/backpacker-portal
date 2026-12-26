import type React from "react";
import { useTranslation } from "react-i18next";
import type { Message } from "@/types/messages";

type MessageBubbleProps = {
  message: Message;
  isMine: boolean;
  showDate?: boolean;
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isMine,
  showDate = false,
}) => {
  const { i18n } = useTranslation();
  const messageDate = message.created_at
    ? new Date(message.created_at)
    : new Date();

  return (
    <div>
      {showDate && (
        <div className="my-3 text-center text-muted-foreground text-xs">
          {messageDate.toLocaleDateString(i18n.resolvedLanguage, {
            weekday: "short",
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </div>
      )}
      <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
        <div className="max-w-[75%]">
          <div
            className={`rounded px-3 py-2 text-sm ${
              isMine ? "bg-primary text-white" : "bg-muted text-foreground"
            }`}
            data-testid="message"
          >
            <div className="wrap-break-word whitespace-pre-wrap">
              {message.text}
            </div>
          </div>
          <div
            className={`mt-1 text-xs ${
              isMine
                ? "text-right text-muted-foreground"
                : "text-left text-muted-foreground"
            }`}
          >
            {messageDate.toLocaleTimeString(i18n.resolvedLanguage, {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
