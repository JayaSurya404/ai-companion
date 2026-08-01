import { Bot, LoaderCircle } from "lucide-react";

export default function CompanionLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
      <div className="text-center">
        <div className="mx-auto flex size-20 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 shadow-2xl shadow-violet-950/40">
          <Bot className="size-10" />
        </div>

        <LoaderCircle className="mx-auto mt-6 size-7 animate-spin text-violet-300" />

        <p className="mt-3 text-sm text-slate-400">
          Preparing Violin’s 3D world…
        </p>
      </div>
    </main>
  );
}