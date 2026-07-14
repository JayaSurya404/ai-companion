"use client";

import {
  useEffect,
  useRef,
} from "react";
import {
  Bot,
  BookOpen,
  Code2,
  HeartHandshake,
  Lightbulb,
  LoaderCircle,
} from "lucide-react";

import { ChatMessage } from "@/components/chat/chat-message";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import type {
  ChatMessage as ChatMessageType,
} from "@/types/chat";
import type {
  MessageSpeechState,
} from "@/types/media";

interface ChatMessageListProps {
  messages: ChatMessageType[];

  isTyping: boolean;
  isLoading: boolean;

  speakingMessageId:
    | string
    | null;

  speechState:
    MessageSpeechState;

  onSuggestion: (
    message: string,
  ) => void;

  onSpeakMessage: (
    message: ChatMessageType,
  ) => void;
}

const suggestions = [
  {
    icon: BookOpen,
    title:
      "Explain a concept",

    prompt:
      "Can you explain a difficult concept to me in a simple way?",
  },
  {
    icon: Code2,
    title:
      "Help with coding",

    prompt:
      "Can you help me understand a programming problem step by step?",
  },
  {
    icon: Lightbulb,
    title: "Generate ideas",

    prompt:
      "Help me brainstorm some creative project ideas.",
  },
  {
    icon: HeartHandshake,
    title:
      "Casual conversation",

    prompt:
      "I would like to have a friendly conversation.",
  },
];

export function ChatMessageList({
  messages,
  isTyping,
  isLoading,
  speakingMessageId,
  speechState,
  onSuggestion,
  onSpeakMessage,
}: ChatMessageListProps) {
  const bottomReference =
    useRef<HTMLDivElement | null>(
      null,
    );

  useEffect(() => {
    bottomReference.current?.scrollIntoView(
      {
        behavior:
          messages.length > 1
            ? "smooth"
            : "auto",

        block: "end",
      },
    );
  }, [
    messages,
    isTyping,
  ]);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <LoaderCircle className="mx-auto size-8 animate-spin text-violet-300" />

          <p className="mt-3 text-sm text-slate-400">
            Loading conversation…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="custom-scrollbar flex-1 overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-3 py-6 sm:px-6 sm:py-8">
        {messages.length ===
        0 ? (
          <div className="my-auto py-8 text-center">
            <div className="relative mx-auto flex size-20 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 shadow-[0_20px_60px_rgba(139,92,246,0.35)]">
              <Bot className="size-10 text-white" />

              <span className="absolute -bottom-1 -right-1 size-5 rounded-full border-[3px] border-slate-950 bg-emerald-400" />
            </div>

            <h2 className="font-display mt-6 text-2xl font-bold text-white sm:text-3xl">
              Hello, I&apos;m Nova
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
              Type, speak, upload a
              file or use your camera.
              Nova can now listen to
              your voice and speak her
              answers aloud.
            </p>

            <div className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-2">
              {suggestions.map(
                (suggestion) => {
                  const Icon =
                    suggestion.icon;

                  return (
                    <button
                      key={
                        suggestion.title
                      }
                      type="button"
                      onClick={() =>
                        onSuggestion(
                          suggestion.prompt,
                        )
                      }
                      className="group rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left transition hover:-translate-y-0.5 hover:border-violet-400/30 hover:bg-white/[0.06]"
                    >
                      <Icon className="size-5 text-violet-300" />

                      <p className="mt-3 text-sm font-semibold text-white">
                        {
                          suggestion.title
                        }
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Tap to start this
                        conversation
                      </p>
                    </button>
                  );
                },
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map(
              (message) => (
                <ChatMessage
                  key={
                    message.id
                  }
                  message={
                    message
                  }
                  speechState={
                    speakingMessageId ===
                    message.id
                      ? speechState
                      : "idle"
                  }
                  onSpeak={
                    onSpeakMessage
                  }
                />
              ),
            )}

            {isTyping && (
              <TypingIndicator />
            )}
          </div>
        )}

        <div ref={bottomReference} />
      </div>
    </div>
  );
}