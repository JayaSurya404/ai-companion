import {
  Bot,
  CheckCheck,
  CircleAlert,
  Clock3,
  LoaderCircle,
  Pause,
  Play,
  UserRound,
  Volume2,
} from "lucide-react";

import { AttachmentPreviewList } from "@/components/chat/attachment-preview";
import type {
  ChatMessage as ChatMessageType,
} from "@/types/chat";
import type {
  MessageSpeechState,
} from "@/types/media";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: ChatMessageType;

  speechState:
    MessageSpeechState;

  onSpeak: (
    message: ChatMessageType,
  ) => void;
}

function formatMessageTime(
  dateValue: string,
): string {
  const date =
    new Date(dateValue);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return "";
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      hour: "2-digit",
      minute: "2-digit",
    },
  ).format(date);
}

export function ChatMessage({
  message,
  speechState,
  onSpeak,
}: ChatMessageProps) {
  const isUser =
    message.role === "user";

  const attachments =
    message.attachments || [];

  return (
    <div
      className={cn(
        "flex items-end gap-2.5",

        isUser
          ? "justify-end"
          : "justify-start",
      )}
    >
      {!isUser && (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 shadow-lg shadow-violet-950/30">
          <Bot className="size-4 text-white" />
        </div>
      )}

      <div
        className={cn(
          "max-w-[88%] sm:max-w-[76%]",
          isUser && "order-first",
        )}
      >
        <div
          className={cn(
            "px-3 py-3 shadow-lg sm:px-4",

            isUser
              ? "rounded-3xl rounded-br-md bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-violet-950/20"
              : "rounded-3xl rounded-bl-md border border-white/10 bg-white/[0.055] text-slate-100 shadow-black/20 backdrop-blur-xl",

            message.status ===
              "error" &&
              "border border-red-400/40",
          )}
        >
          {attachments.length >
            0 && (
            <div
              className={cn(
                message.content &&
                  "mb-3",
              )}
            >
              <AttachmentPreviewList
                attachments={
                  attachments
                }
                variant="message"
              />
            </div>
          )}

          {message.content && (
            <p className="whitespace-pre-wrap break-words px-1 text-sm leading-6 sm:text-[15px] sm:leading-7">
              {message.content}
            </p>
          )}

          <div
            className={cn(
              "mt-2 flex items-center gap-2 px-1 text-[10px]",

              isUser
                ? "justify-end text-violet-100/80"
                : "justify-between text-slate-500",
            )}
          >
            {!isUser && (
              <button
                type="button"
                onClick={() =>
                  onSpeak(message)
                }
                aria-label="Play Nova response"
                className={cn(
                  "flex size-7 items-center justify-center rounded-lg transition",

                  speechState ===
                    "speaking" ||
                    speechState ===
                      "paused"
                    ? "bg-violet-500/20 text-violet-200"
                    : "text-slate-500 hover:bg-white/10 hover:text-violet-200",
                )}
              >
                {speechState ===
                "loading" ? (
                  <LoaderCircle className="size-3.5 animate-spin" />
                ) : speechState ===
                  "speaking" ? (
                  <Pause className="size-3.5" />
                ) : speechState ===
                  "paused" ? (
                  <Play className="size-3.5" />
                ) : (
                  <Volume2 className="size-3.5" />
                )}
              </button>
            )}

            <div className="flex items-center gap-1">
              <span>
                {formatMessageTime(
                  message.createdAt,
                )}
              </span>

              {isUser &&
                message.status ===
                  "sending" && (
                  <Clock3 className="size-3" />
                )}

              {isUser &&
                (!message.status ||
                  message.status ===
                    "sent") && (
                  <CheckCheck className="size-3" />
                )}

              {isUser &&
                message.status ===
                  "error" && (
                  <CircleAlert className="size-3 text-red-200" />
                )}
            </div>
          </div>
        </div>

        {message.status ===
          "error" && (
          <p className="mt-1 text-right text-[11px] text-red-300">
            Message was not sent.
          </p>
        )}
      </div>

      {isUser && (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
          <UserRound className="size-4 text-slate-300" />
        </div>
      )}
    </div>
  );
}