import type React from "react";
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
  const messageDate = message.created_at
    ? new Date(message.created_at)
    : new Date();

  return (
    <div>
      {showDate && (
        <div className="my-3 text-center text-gray-500 text-xs">
          {messageDate.toLocaleDateString(undefined, {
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
              isMine ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-900"
            }`}
            data-testid="message"
          >
            <div className="wrap-break-word whitespace-pre-wrap">
              {message.text}
            </div>
          </div>
          <div
            className={`mt-1 text-xs ${
              isMine ? "text-right text-gray-500" : "text-left text-gray-500"
            }`}
          >
            {messageDate.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
