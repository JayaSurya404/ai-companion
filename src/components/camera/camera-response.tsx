"use client";

import {
  Bot,
  Camera,
  ImageIcon,
  LoaderCircle,
  SendHorizontal,
  Sparkles,
} from "lucide-react";

interface CameraResponseProps {
  question: string;
  answer: string;

  hasCapturedFrame: boolean;
  cameraActive: boolean;
  isAnalyzing: boolean;

  onQuestionChange: (
    value: string,
  ) => void;

  onAnalyzeLiveFrame: () => void;
  onAnalyzeCapturedFrame: () => void;
}

const suggestedQuestions = [
  "What is visible in front of the camera?",
  "What colour is this object?",
  "Which object appears bigger?",
  "Can you read the text visible here?",
];

export function CameraResponse({
  question,
  answer,
  hasCapturedFrame,
  cameraActive,
  isAnalyzing,
  onQuestionChange,
  onAnalyzeLiveFrame,
  onAnalyzeCapturedFrame,
}: CameraResponseProps) {
  return (
    <aside className="flex h-full flex-col rounded-[2rem] border border-white/10 bg-white/[0.035] p-4 shadow-2xl shadow-black/20 backdrop-blur-2xl sm:p-6">
      <div className="flex items-center gap-3">
        <div className="relative flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500">
          <Bot className="size-6 text-white" />

          <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-slate-950 bg-emerald-400" />
        </div>

        <div>
          <h2 className="font-display font-bold text-white">
            Ask Nova
          </h2>

          <p className="text-xs text-emerald-300">
            Gemini vision is ready
          </p>
        </div>
      </div>

      <div className="mt-6">
        <label
          htmlFor="camera-question"
          className="text-sm font-semibold text-slate-200"
        >
          What would you like to know?
        </label>

        <textarea
          id="camera-question"
          value={question}
          onChange={(event) =>
            onQuestionChange(
              event.target.value,
            )
          }
          maxLength={2_000}
          rows={4}
          placeholder="For example: What is this object?"
          className="custom-scrollbar mt-3 w-full resize-none rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/50 focus:bg-black/30"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {suggestedQuestions.map(
            (suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() =>
                  onQuestionChange(
                    suggestion,
                  )
                }
                className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-left text-[11px] text-slate-400 transition hover:border-violet-400/30 hover:bg-violet-400/10 hover:text-violet-100"
              >
                {suggestion}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        <button
          type="button"
          onClick={
            onAnalyzeLiveFrame
          }
          disabled={
            !cameraActive ||
            isAnalyzing ||
            !question.trim()
          }
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
        >
          {isAnalyzing ? (
            <LoaderCircle className="size-5 animate-spin" />
          ) : (
            <Camera className="size-5" />
          )}

          {isAnalyzing
            ? "Nova is analyzing…"
            : "Analyze current frame"}
        </button>

        <button
          type="button"
          onClick={
            onAnalyzeCapturedFrame
          }
          disabled={
            !hasCapturedFrame ||
            isAnalyzing ||
            !question.trim()
          }
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/30 hover:bg-cyan-400/10 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ImageIcon className="size-5" />

          Analyze captured photo
        </button>
      </div>

      <div className="mt-6 min-h-0 flex-1">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-violet-300" />

          <h3 className="text-sm font-semibold text-white">
            Nova&apos;s answer
          </h3>
        </div>

        <div className="custom-scrollbar mt-3 max-h-[380px] min-h-40 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-4">
          {isAnalyzing ? (
            <div className="flex min-h-32 items-center justify-center">
              <div className="text-center">
                <LoaderCircle className="mx-auto size-7 animate-spin text-violet-300" />

                <p className="mt-3 text-xs text-slate-400">
                  Examining the camera
                  frame…
                </p>
              </div>
            </div>
          ) : answer ? (
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-200">
              {answer}
            </p>
          ) : (
            <div className="flex min-h-32 items-center justify-center text-center">
              <div>
                <SendHorizontal className="mx-auto size-6 text-slate-600" />

                <p className="mt-3 text-xs leading-6 text-slate-500">
                  Nova&apos;s visual answer
                  will appear here.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}