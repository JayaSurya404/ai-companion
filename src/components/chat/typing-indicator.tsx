import { Bot } from "lucide-react";

export function TypingIndicator() {
  return (
    <div className="flex items-end gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500">
        <Bot className="size-4 text-white" />
      </div>

      <div className="rounded-3xl rounded-bl-md border border-white/10 bg-white/[0.055] px-5 py-4 backdrop-blur-xl">
        <div className="flex items-center gap-1.5">
          <span className="size-2 animate-bounce rounded-full bg-violet-300 [animation-delay:-0.3s]" />
          <span className="size-2 animate-bounce rounded-full bg-fuchsia-300 [animation-delay:-0.15s]" />
          <span className="size-2 animate-bounce rounded-full bg-cyan-300" />
        </div>

        <p className="mt-2 text-xs text-slate-400">
          Nova is typing…
        </p>
      </div>
    </div>
  );
}