"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  Camera,
  Menu,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";

interface ChatHeaderProps {
  title: string;

  voiceRepliesEnabled: boolean;
  isSpeechActive: boolean;

  onOpenSidebar: () => void;

  onToggleVoiceReplies:
    () => void;

  onStopSpeech: () => void;
}

export function ChatHeader({
  title,
  voiceRepliesEnabled,
  isSpeechActive,
  onOpenSidebar,
  onToggleVoiceReplies,
  onStopSpeech,
}: ChatHeaderProps) {
  return (
    <header className="flex min-h-20 items-center justify-between gap-3 border-b border-white/10 bg-slate-950/70 px-3 backdrop-blur-2xl sm:px-5">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open conversation history"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white lg:hidden"
        >
          <Menu className="size-5" />
        </button>

        <Link
          href="/"
          aria-label="Return to home page"
          className="hidden size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white sm:flex"
        >
          <ArrowLeft className="size-5" />
        </Link>

        <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500">
          <Bot className="size-6 text-white" />

          <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-slate-950 bg-emerald-400" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-semibold text-white sm:text-base">
              {title}
            </h1>

            <Sparkles className="hidden size-4 shrink-0 text-violet-300 sm:block" />
          </div>

          <p className="text-xs text-emerald-300">
            Nova is online
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {isSpeechActive && (
          <button
            type="button"
            onClick={onStopSpeech}
            aria-label="Stop Nova voice"
            className="flex size-10 items-center justify-center rounded-xl border border-red-400/20 bg-red-500/10 text-red-200 transition hover:bg-red-500/20"
          >
            <VolumeX className="size-5" />
          </button>
        )}

        <button
          type="button"
          onClick={
            onToggleVoiceReplies
          }
          aria-label={
            voiceRepliesEnabled
              ? "Disable automatic voice replies"
              : "Enable automatic voice replies"
          }
          title={
            voiceRepliesEnabled
              ? "Automatic voice replies are enabled"
              : "Automatic voice replies are disabled"
          }
          className={
            voiceRepliesEnabled
              ? "flex size-10 items-center justify-center rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-200 transition hover:bg-fuchsia-500/25"
              : "flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          }
        >
          {voiceRepliesEnabled ? (
            <Volume2 className="size-5" />
          ) : (
            <VolumeX className="size-5" />
          )}
        </button>

        <Link
          href="/camera"
          aria-label="Open Live Camera AI"
          className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200"
        >
          <Camera className="size-5" />
        </Link>

        <Link
          href="/companion"
          aria-label="Open 3D companion"
          className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-violet-400/40 hover:bg-violet-400/10 sm:flex"
        >
          <Bot className="size-4" />
          3D Friend
        </Link>
      </div>
    </header>
  );
}