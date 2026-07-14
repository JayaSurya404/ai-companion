import Link from "next/link";
import { Sparkles } from "lucide-react";

import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface AppLogoProps {
  className?: string;
  showText?: boolean;
}

export function AppLogo({
  className,
  showText = true,
}: AppLogoProps) {
  return (
    <Link
      href="/"
      aria-label={`${APP_NAME} home`}
      className={cn(
        "inline-flex items-center gap-3 rounded-xl",
        "focus-visible:outline-none focus-visible:ring-2",
        "focus-visible:ring-violet-400",
        className,
      )}
    >
      <span className="relative flex size-10 items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br from-violet-600 via-fuchsia-600 to-cyan-500 shadow-[0_8px_35px_rgba(139,92,246,0.4)]">
        <Sparkles className="relative z-10 size-5 text-white" />

        <span className="absolute inset-0 bg-white/10" />
      </span>

      {showText && (
        <span className="font-display text-lg font-bold tracking-tight text-white">
          {APP_NAME}
        </span>
      )}
    </Link>
  );
}