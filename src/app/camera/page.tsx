import Link from "next/link";
import { ArrowLeft, Camera } from "lucide-react";

export default function CameraPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-panel w-full max-w-xl rounded-3xl p-8 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600">
          <Camera className="size-8 text-white" />
        </div>

        <h1 className="font-display mt-6 text-3xl font-bold text-white">
          Live Camera AI
        </h1>

        <p className="mt-3 leading-7 text-slate-400">
          Camera preview, frame capture, voice questions, and AI vision
          analysis will be implemented in the camera phase.
        </p>

        <Link
          href="/"
          className="mt-7 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>
      </div>
    </main>
  );
}