"use client";

import { useState } from "react";
import { Download, Share, X } from "lucide-react";

import { usePWA } from "@/components/pwa/pwa-provider";
import { cn } from "@/lib/utils";

interface PWAInstallButtonProps {
  className?: string;
  variant?: "button" | "sidebar" | "mobile";
}

export function PWAInstallButton({
  className,
  variant = "button",
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWA();
  const [showIOSTip, setShowIOSTip] = useState(false);

  // If already installed or neither installable nor iOS, do not render
  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSTip(true);
    }
  }

  if (variant === "sidebar") {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={handleClick}
          className={cn(
            "flex w-full items-center gap-3 rounded-2xl border border-violet-500/20 bg-violet-500/10 px-3.5 py-2.5 text-xs font-medium text-violet-200 transition hover:bg-violet-500/20 hover:text-white",
            className
          )}
        >
          <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-violet-600/30 text-violet-300">
            <Download className="size-3.5" />
          </div>
          <div className="text-left">
            <p className="font-semibold text-white">Install App</p>
            <p className="text-[10px] text-violet-300/80">
              Run standalone on your device
            </p>
          </div>
        </button>

        {showIOSTip && (
          <div className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl border border-white/10 bg-slate-900/95 p-3 text-xs shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between pb-1">
              <span className="font-semibold text-white">Install on iOS</span>
              <button
                type="button"
                onClick={() => setShowIOSTip(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              Tap the Safari <Share className="inline size-3" /> Share button,
              then tap <strong className="text-white">Add to Home Screen</strong>.
            </p>
          </div>
        )}
      </div>
    );
  }

  if (variant === "mobile") {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={handleClick}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-sm font-medium text-violet-200 transition hover:bg-violet-500/20 hover:text-white",
            className
          )}
        >
          <Download className="size-4" />
          <span>Install App</span>
        </button>

        {showIOSTip && (
          <div className="mt-2 rounded-xl border border-white/10 bg-slate-900/95 p-3 text-xs shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between pb-1">
              <span className="font-semibold text-white">Install on iOS</span>
              <button
                type="button"
                onClick={() => setShowIOSTip(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              Tap the Safari <Share className="inline size-3" /> Share button,
              then tap <strong className="text-white">Add to Home Screen</strong>.
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200 transition hover:bg-violet-500/20 hover:text-white",
          className
        )}
      >
        <Download className="size-3.5" />
        <span>Install App</span>
      </button>

      {showIOSTip && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-white/10 bg-slate-900/95 p-3 text-xs shadow-2xl backdrop-blur-md z-50">
          <div className="flex items-center justify-between pb-1">
            <span className="font-semibold text-white">Install on iOS</span>
            <button
              type="button"
              onClick={() => setShowIOSTip(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300">
            Tap the Safari <Share className="inline size-3" /> Share button below,
            then tap <strong className="text-white">Add to Home Screen</strong>.
          </p>
        </div>
      )}
    </div>
  );
}
