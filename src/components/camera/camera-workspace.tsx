"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  Camera,
  CircleAlert,
  MessageCircle,
  ShieldCheck,
  X,
} from "lucide-react";

import { CameraControls } from "@/components/camera/camera-controls";
import { CameraPreview } from "@/components/camera/camera-preview";
import { CameraResponse } from "@/components/camera/camera-response";
import { useCamera } from "@/hooks/use-camera";
import { getOrCreateBrowserSessionId } from "@/lib/browser-session";
import type {
  VisionApiResponse,
} from "@/types/chat";
import type {
  CapturedFrame,
} from "@/types/media";

async function readErrorMessage(
  response: Response,
): Promise<string> {
  try {
    const result =
      (await response.json()) as {
        error?: string;
      };

    return (
      result.error ||
      "The request could not be completed."
    );
  } catch {
    return "The request could not be completed.";
  }
}

export function CameraWorkspace() {
  const videoReference =
    useRef<HTMLVideoElement | null>(
      null,
    );

  const {
    stream,
    status,
    error: cameraError,

    facingMode,
    cameras,
    canSwitchCamera,

    startCamera,
    stopCamera,
    switchCamera,
    captureFrame,
  } = useCamera();

  const [sessionId, setSessionId] =
    useState("");

  const [question, setQuestion] =
    useState(
      "What is visible in front of the camera?",
    );

  const [answer, setAnswer] =
    useState("");

  const [
    capturedFrame,
    setCapturedFrame,
  ] = useState<CapturedFrame | null>(
    null,
  );

  const [
    isAnalyzing,
    setIsAnalyzing,
  ] = useState(false);

  const [
    analysisError,
    setAnalysisError,
  ] = useState("");

  useEffect(() => {
    setSessionId(
      getOrCreateBrowserSessionId(),
    );

    void startCamera({
      facingMode: "environment",
    });

    return () => {
      stopCamera();
    };
  }, [
    startCamera,
    stopCamera,
  ]);

  function captureCurrentFrame():
    CapturedFrame | null {
    try {
      const frame =
        captureFrame(
          videoReference.current,
        );

      setCapturedFrame(frame);
      setAnalysisError("");

      return frame;
    } catch (captureError) {
      setAnalysisError(
        captureError instanceof Error
          ? captureError.message
          : "The camera frame could not be captured.",
      );

      return null;
    }
  }

  async function analyzeFrame(
    frame: CapturedFrame,
  ): Promise<void> {
    const trimmedQuestion =
      question.trim();

    if (!trimmedQuestion) {
      setAnalysisError(
        "Enter a question about the camera frame.",
      );

      return;
    }

    const activeSessionId =
      sessionId ||
      getOrCreateBrowserSessionId();

    if (!sessionId) {
      setSessionId(
        activeSessionId,
      );
    }

    setIsAnalyzing(true);
    setAnalysisError("");
    setAnswer("");

    try {
      const response = await fetch(
        "/api/vision",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            sessionId:
              activeSessionId,

            question:
              trimmedQuestion,

            imageDataUrl:
              frame.dataUrl,
          }),
        },
      );

      const result =
        (await response.json()) as VisionApiResponse;

      if (
        !response.ok ||
        !result.success
      ) {
        throw new Error(
          result.success
            ? "The image could not be analyzed."
            : result.error,
        );
      }

      setAnswer(result.answer);
    } catch (requestError) {
      setAnalysisError(
        requestError instanceof Error
          ? requestError.message
          : "The camera frame could not be analyzed.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleAnalyzeLiveFrame():
    Promise<void> {
    const frame =
      captureCurrentFrame();

    if (!frame) {
      return;
    }

    await analyzeFrame(frame);
  }

  async function handleAnalyzeCapturedFrame():
    Promise<void> {
    if (!capturedFrame) {
      setAnalysisError(
        "Capture a photo before analyzing it.",
      );

      return;
    }

    await analyzeFrame(
      capturedFrame,
    );
  }

  async function handleSwitchCamera():
    Promise<void> {
    setCapturedFrame(null);
    setAnswer("");
    setAnalysisError("");

    await switchCamera();
  }

  async function handleRestartCamera():
    Promise<void> {
    setCapturedFrame(null);
    setAnswer("");
    setAnalysisError("");

    await startCamera({
      facingMode,
    });
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="site-grid-background pointer-events-none absolute inset-0 opacity-50" />

      <div className="pointer-events-none absolute -left-40 top-20 size-[450px] rounded-full bg-violet-600/10 blur-[120px]" />

      <div className="pointer-events-none absolute -right-40 top-40 size-[450px] rounded-full bg-cyan-500/10 blur-[120px]" />

      <header className="relative z-30 border-b border-white/10 bg-slate-950/75 px-4 py-4 backdrop-blur-2xl sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Return to home"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="size-5" />
            </Link>

            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-500 to-violet-600">
              <Camera className="size-6 text-white" />
            </div>

            <div className="min-w-0">
              <h1 className="font-display truncate text-base font-bold text-white sm:text-xl">
                Live Camera AI
              </h1>

              <p className="hidden text-xs text-slate-400 sm:block">
                Show Nova something and
                ask about it
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 md:flex">
              <ShieldCheck className="size-4" />

              Camera stays in your browser
            </div>

            <Link
              href="/chat"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 text-sm font-semibold text-slate-200 transition hover:border-violet-400/30 hover:bg-violet-400/10 sm:px-4"
            >
              <MessageCircle className="size-4" />

              <span className="hidden sm:inline">
                Back to chat
              </span>
            </Link>

            <Link
              href="/companion"
              aria-label="Open 3D companion"
              className="hidden size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white sm:flex"
            >
              <Bot className="size-5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        {analysisError && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-red-300" />

            <p className="flex-1 leading-6">
              {analysisError}
            </p>

            <button
              type="button"
              onClick={() =>
                setAnalysisError("")
              }
              aria-label="Close error"
              className="flex size-6 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.65fr)] lg:gap-6">
          <div className="min-w-0">
            <CameraPreview
              videoReference={
                videoReference
              }
              stream={stream}
              status={status}
              error={cameraError}
              facingMode={
                facingMode
              }
              capturedFrame={
                capturedFrame
              }
              onRetry={() => {
                void handleRestartCamera();
              }}
              onClearCapturedFrame={() => {
                setCapturedFrame(null);
                setAnswer("");
              }}
            />

            <CameraControls
              status={status}
              canSwitchCamera={
                canSwitchCamera ||
                cameras.length > 1
              }
              onStart={() => {
                void handleRestartCamera();
              }}
              onStop={() => {
                stopCamera();
                setCapturedFrame(null);
                setAnswer("");
              }}
              onSwitch={() => {
                void handleSwitchCamera();
              }}
              onCapture={() => {
                captureCurrentFrame();
              }}
            />

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                <p className="text-xs font-semibold text-cyan-200">
                  1. Point
                </p>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Point your camera at an
                  object, text or scene.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                <p className="text-xs font-semibold text-violet-200">
                  2. Ask
                </p>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Type a clear question
                  about what is visible.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                <p className="text-xs font-semibold text-fuchsia-200">
                  3. Analyze
                </p>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Nova captures the frame
                  and sends it to Gemini.
                </p>
              </div>
            </div>
          </div>

          <CameraResponse
            question={question}
            answer={answer}
            hasCapturedFrame={
              Boolean(capturedFrame)
            }
            cameraActive={
              status === "active"
            }
            isAnalyzing={
              isAnalyzing
            }
            onQuestionChange={
              setQuestion
            }
            onAnalyzeLiveFrame={() => {
              void handleAnalyzeLiveFrame();
            }}
            onAnalyzeCapturedFrame={() => {
              void handleAnalyzeCapturedFrame();
            }}
          />
        </div>
      </main>
    </div>
  );
}