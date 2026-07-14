"use client";

import {
  type RefObject,
  useEffect,
} from "react";
import {
  Camera,
  LoaderCircle,
  ScanLine,
} from "lucide-react";

import { PermissionMessage } from "@/components/shared/permission-message";
import type {
  CameraErrorInfo,
  CameraFacingMode,
  CameraStatus,
  CapturedFrame,
} from "@/types/media";
import { cn } from "@/lib/utils";

interface CameraPreviewProps {
  videoReference:
    RefObject<HTMLVideoElement | null>;

  stream: MediaStream | null;
  status: CameraStatus;
  error: CameraErrorInfo | null;

  facingMode: CameraFacingMode;

  capturedFrame:
    | CapturedFrame
    | null;

  onRetry: () => void;
  onClearCapturedFrame: () => void;
}

export function CameraPreview({
  videoReference,
  stream,
  status,
  error,
  facingMode,
  capturedFrame,
  onRetry,
  onClearCapturedFrame,
}: CameraPreviewProps) {
  useEffect(() => {
    const videoElement =
      videoReference.current;

    if (!videoElement) {
      return;
    }

    if (!stream) {
      videoElement.srcObject = null;
      return;
    }

    videoElement.srcObject = stream;

    const startPlayback =
      async () => {
        try {
          await videoElement.play();
        } catch (playbackError) {
          console.warn(
            "Camera preview playback error:",
            playbackError,
          );
        }
      };

    void startPlayback();

    return () => {
      if (
        videoElement.srcObject ===
        stream
      ) {
        videoElement.srcObject =
          null;
      }
    };
  }, [stream, videoReference]);

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-black shadow-[0_25px_80px_rgba(0,0,0,0.4)]">
      <div className="relative aspect-[4/3] min-h-[300px] w-full overflow-hidden bg-slate-950 sm:aspect-video">
        {status === "active" &&
          stream && (
            <video
              ref={videoReference}
              autoPlay
              muted
              playsInline
              className={cn(
                "h-full w-full object-cover",

                facingMode === "user" &&
                  "-scale-x-100",
              )}
            />
          )}

        {status === "requesting" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <LoaderCircle className="mx-auto size-10 animate-spin text-violet-300" />

              <p className="mt-4 text-sm font-medium text-slate-300">
                Requesting camera
                permission…
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Allow access in your
                browser prompt.
              </p>
            </div>
          </div>
        )}

        {status === "idle" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-3xl border border-white/10 bg-white/5">
                <Camera className="size-8 text-slate-400" />
              </div>

              <p className="mt-4 text-sm font-medium text-slate-300">
                Camera is stopped
              </p>
            </div>
          </div>
        )}

        {(status === "error" ||
          status ===
            "unsupported") && (
          <PermissionMessage
            title="Camera unavailable"
            message={
              error?.message ||
              "The camera could not be opened."
            }
            onAction={onRetry}
          />
        )}

        {status === "active" && (
          <>
            <div className="pointer-events-none absolute inset-4 rounded-3xl border border-white/20">
              <span className="absolute -left-px -top-px size-8 rounded-tl-3xl border-l-2 border-t-2 border-cyan-300" />

              <span className="absolute -right-px -top-px size-8 rounded-tr-3xl border-r-2 border-t-2 border-cyan-300" />

              <span className="absolute -bottom-px -left-px size-8 rounded-bl-3xl border-b-2 border-l-2 border-cyan-300" />

              <span className="absolute -bottom-px -right-px size-8 rounded-br-3xl border-b-2 border-r-2 border-cyan-300" />
            </div>

            <div className="pointer-events-none absolute inset-x-6 top-1/2 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent shadow-[0_0_18px_rgba(103,232,249,0.8)]" />

            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-2 text-xs font-medium text-white backdrop-blur-xl">
              <span className="size-2 animate-pulse rounded-full bg-emerald-400" />

              Live
            </div>

            <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-2 text-xs text-slate-200 backdrop-blur-xl">
              <ScanLine className="size-4 text-cyan-300" />

              {facingMode === "user"
                ? "Front camera"
                : "Rear camera"}
            </div>

            <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-center text-xs text-slate-200 backdrop-blur-xl">
              Point the camera at an
              object and ask Nova a
              question.
            </div>
          </>
        )}

        {capturedFrame && (
          <div className="absolute bottom-20 right-4 z-20 w-32 overflow-hidden rounded-2xl border-2 border-white/30 bg-black shadow-2xl sm:w-40">
            <div
              role="img"
              aria-label="Captured camera frame"
              className="aspect-[4/3] w-full bg-cover bg-center"
              style={{
                backgroundImage: `url("${capturedFrame.dataUrl}")`,
              }}
            />

            <button
              type="button"
              onClick={
                onClearCapturedFrame
              }
              className="w-full bg-black/80 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-red-500"
            >
              Retake photo
            </button>
          </div>
        )}
      </div>
    </section>
  );
}