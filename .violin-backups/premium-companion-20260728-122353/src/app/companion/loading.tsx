import { LoaderCircle, Sparkles } from "lucide-react";

export default function CompanionLoading() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b1020] px-4 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(167,139,250,0.22),transparent_30%),radial-gradient(circle_at_75%_70%,rgba(103,232,249,0.13),transparent_30%),linear-gradient(135deg,#0b1020,#17152f,#0b1c28)]" />

      <div className="relative text-center">
        <div className="mx-auto flex size-20 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 shadow-2xl shadow-violet-950/35">
          <Sparkles className="size-9" />
        </div>

        <LoaderCircle className="mx-auto mt-6 size-7 animate-spin text-violet-300" />

        <p className="mt-3 text-sm font-medium text-slate-300">
          Preparing Violin...
        </p>

        <p className="mt-1 text-xs text-slate-500">
          Loading the premium anime companion
        </p>
      </div>
    </main>
  );
}
