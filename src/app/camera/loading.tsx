import {
  Camera,
  LoaderCircle,
} from "lucide-react";

export default function CameraLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-cyan-500 to-violet-600">
          <Camera className="size-8 text-white" />
        </div>

        <LoaderCircle className="mx-auto mt-6 size-7 animate-spin text-violet-300" />

        <p className="mt-3 text-sm text-slate-400">
          Opening Live Camera AI…
        </p>
      </div>
    </main>
  );
}