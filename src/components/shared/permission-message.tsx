"use client";

import {
  CameraOff,
  RefreshCw,
} from "lucide-react";

interface PermissionMessageProps {
  title: string;
  message: string;

  actionLabel?: string;
  onAction?: () => void;
}

export function PermissionMessage({
  title,
  message,
  actionLabel = "Try again",
  onAction,
}: PermissionMessageProps) {
  return (
    <div className="flex min-h-[300px] w-full items-center justify-center px-5 py-10 text-center">
      <div className="max-w-md">
        <div className="mx-auto flex size-16 items-center justify-center rounded-3xl border border-red-400/20 bg-red-500/10">
          <CameraOff className="size-8 text-red-300" />
        </div>

        <h2 className="font-display mt-5 text-xl font-bold text-white sm:text-2xl">
          {title}
        </h2>

        <p className="mt-3 text-sm leading-7 text-slate-400">
          {message}
        </p>

        {onAction && (
          <button
            type="button"
            onClick={onAction}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5"
          >
            <RefreshCw className="size-4" />

            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}