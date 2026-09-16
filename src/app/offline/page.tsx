"use client";

import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";

import { AppLogo } from "@/components/shared/app-logo";
import { buttonVariants } from "@/components/ui/button";

export default function OfflinePage() {
  function handleReload() {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-between p-4 sm:p-6 lg:p-8">
      <div className="site-grid-background pointer-events-none absolute inset-0" />

      <header className="relative z-10 flex w-full max-w-7xl justify-start pt-2">
        <AppLogo />
      </header>

      <main className="relative z-10 my-auto flex w-full max-w-md flex-col items-center text-center">
        <div className="glass-panel w-full rounded-3xl p-8 sm:p-10">
          <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-violet-400 shadow-[0_0_30px_rgba(139,92,246,0.3)]">
            <WifiOff className="size-8" />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
            <span className="size-1.5 rounded-full bg-violet-400" />
            Offline Mode
          </span>

          <h1 className="mt-4 text-xl font-bold tracking-tight text-white sm:text-2xl">
            You are currently offline
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            AI Companion requires an active internet connection to generate AI responses, process voice and camera inputs, and sync your conversations.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleReload}
              className={buttonVariants({
                variant: "primary",
                size: "lg",
              })}
            >
              <RefreshCw className="size-4" />
              Try Reconnecting
            </button>

            <Link
              href="/"
              className={buttonVariants({
                variant: "secondary",
                size: "md",
              })}
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>

      <footer className="relative z-10 pb-4 text-xs text-slate-600">
        AI Companion PWA Shell
      </footer>
    </div>
  );
}
