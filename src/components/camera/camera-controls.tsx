"use client";

import {
  Camera,
  CameraOff,
  RefreshCw,
  SwitchCamera,
} from "lucide-react";

import type {
  CameraStatus,
} from "@/types/media";

interface CameraControlsProps {
  status: CameraStatus;
  canSwitchCamera: boolean;

  onStart: () => void;
  onStop: () => void;
  onSwitch: () => void;
  onCapture: () => void;
}

export function CameraControls({
  status,
  canSwitchCamera,
  onStart,
  onStop,
  onSwitch,
  onCapture,
}: CameraControlsProps) {
  const cameraIsActive =
    status === "active";

  const cameraIsRequesting =
    status === "requesting";

  return (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-center">
      {!cameraIsActive ? (
        <button
          type="button"
          onClick={onStart}
          disabled={cameraIsRequesting}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-50"
        >
          {cameraIsRequesting ? (
            <RefreshCw className="size-4 animate-spin" />
          ) : (
            <Camera className="size-4" />
          )}

          {cameraIsRequesting
            ? "Opening…"
            : "Start camera"}
        </button>
      ) : (
        <button
          type="button"
          onClick={onStop}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-red-400/25 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-200 transition hover:bg-red-500/20"
        >
          <CameraOff className="size-4" />

          Stop camera
        </button>
      )}

      <button
        type="button"
        onClick={onSwitch}
        disabled={
          !cameraIsActive ||
          !canSwitchCamera
        }
        title={
          canSwitchCamera
            ? "Switch camera"
            : "Only one camera was detected"
        }
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/30 hover:bg-cyan-400/10 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <SwitchCamera className="size-4" />

        Switch camera
      </button>

      <button
        type="button"
        onClick={onCapture}
        disabled={!cameraIsActive}
        className="col-span-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-violet-400/40 hover:bg-violet-400/10 disabled:cursor-not-allowed disabled:opacity-35 sm:col-span-1"
      >
        <span className="flex size-5 items-center justify-center rounded-full border-2 border-white">
          <span className="size-2 rounded-full bg-white" />
        </span>

        Capture photo
      </button>
    </div>
  );
}