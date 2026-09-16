"use client";

import {
  Bot,
  MessageCircle,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { AppLogo } from "@/components/shared/app-logo";
import { PWAInstallButton } from "@/components/pwa/pwa-install-button";
import type { ConversationSummary } from "@/types/chat";
import { cn } from "@/lib/utils";

interface ConversationSidebarProps {
  conversations: ConversationSummary[];
  selectedConversationId: string | null;
  isLoading: boolean;
  showCloseButton?: boolean;
  onSelectConversation: (
    conversationId: string,
  ) => void;
  onNewConversation: () => void;
  onDeleteConversation: (
    conversationId: string,
  ) => void;
  onClose?: () => void;
}

function formatConversationDate(
  dateValue: string,
): string {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const today = new Date();

  const isToday =
    date.getDate() === today.getDate() &&
    date.getMonth() ===
      today.getMonth() &&
    date.getFullYear() ===
      today.getFullYear();

  if (isToday) {
    return new Intl.DateTimeFormat(
      undefined,
      {
        hour: "2-digit",
        minute: "2-digit",
      },
    ).format(date);
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      day: "2-digit",
      month: "short",
    },
  ).format(date);
}

export function ConversationSidebar({
  conversations,
  selectedConversationId,
  isLoading,
  showCloseButton = false,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onClose,
}: ConversationSidebarProps) {
  return (
    <aside className="flex h-full w-full flex-col border-r border-white/10 bg-slate-950/85 backdrop-blur-2xl">
      <div className="flex min-h-20 items-center justify-between border-b border-white/10 px-5">
        <AppLogo />

        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conversation history"
            className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="p-4">
        <button
          type="button"
          onClick={onNewConversation}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5"
        >
          <Plus className="size-5" />
          New conversation
        </button>
      </div>

      <div className="flex items-center justify-between px-5 pb-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          Recent chats
        </p>

        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-slate-500">
          {conversations.length}
        </span>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {isLoading ? (
          <div className="space-y-3 px-1">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse rounded-2xl border border-white/5 bg-white/[0.025]"
              />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="mx-1 rounded-2xl border border-dashed border-white/10 px-5 py-8 text-center">
            <Bot className="mx-auto size-7 text-slate-600" />

            <p className="mt-3 text-sm font-medium text-slate-400">
              No conversations yet
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-600">
              Send your first message to
              Nova.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {conversations.map(
              (conversation) => {
                const isSelected =
                  selectedConversationId ===
                  conversation.id;

                return (
                  <div
                    key={conversation.id}
                    className={cn(
                      "group relative rounded-2xl border transition",
                      isSelected
                        ? "border-violet-400/30 bg-violet-500/10"
                        : "border-transparent hover:border-white/10 hover:bg-white/[0.04]",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onSelectConversation(
                          conversation.id,
                        )
                      }
                      className="w-full p-3.5 pr-11 text-left"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                            isSelected
                              ? "bg-violet-500/20 text-violet-200"
                              : "bg-white/5 text-slate-500",
                          )}
                        >
                          <MessageCircle className="size-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={cn(
                                "truncate text-sm font-medium",
                                isSelected
                                  ? "text-white"
                                  : "text-slate-300",
                              )}
                            >
                              {
                                conversation.title
                              }
                            </p>

                            <span className="shrink-0 text-[10px] text-slate-600">
                              {formatConversationDate(
                                conversation.updatedAt,
                              )}
                            </span>
                          </div>

                          <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                            {conversation.preview ||
                              "New conversation"}
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();

                        onDeleteConversation(
                          conversation.id,
                        );
                      }}
                      aria-label={`Delete ${conversation.title}`}
                      className="absolute bottom-3.5 right-3 flex size-7 items-center justify-center rounded-lg text-slate-700 opacity-0 transition hover:bg-red-500/10 hover:text-red-300 group-hover:opacity-100"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4">
        <PWAInstallButton variant="sidebar" />

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500">
            <Bot className="size-4 text-white" />
          </div>

          <div>
            <p className="text-xs font-semibold text-white">
              Nova Companion
            </p>

            <p className="text-[10px] text-emerald-300">
              Ready to help
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}