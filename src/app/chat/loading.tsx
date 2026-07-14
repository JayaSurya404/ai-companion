import { LoaderCircle } from "lucide-react";

export default function ChatLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950">
      <div className="text-center">
        <LoaderCircle className="mx-auto size-9 animate-spin text-violet-300" />

        <p className="mt-4 text-sm text-slate-400">
          Opening AI Companion…
        </p>
      </div>
    </main>
  );
}