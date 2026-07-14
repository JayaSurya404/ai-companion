"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  LoaderCircle,
  Mic,
  Square,
  Volume2,
  X,
} from "lucide-react";

import { useMediaRecorder } from "@/hooks/use-media-recorder";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import type {
  SpeechToTextApiResponse,
} from "@/types/chat";
import {
  MAX_VOICE_RECORDING_SECONDS,
} from "@/types/media";

interface VoiceRecorderProps {
  sessionId: string;
  disabled?: boolean;

  onTranscript: (
    transcript: string,
  ) => void;

  onError: (
    message: string,
  ) => void;

  onRecordingStart?: () => void;
}

function formatDuration(
  totalSeconds: number,
): string {
  const minutes =
    Math.floor(
      totalSeconds / 60,
    );

  const seconds =
    totalSeconds % 60;

  return `${minutes}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

export function VoiceRecorder({
  sessionId,
  disabled = false,
  onTranscript,
  onError,
  onRecordingStart,
}: VoiceRecorderProps) {
  const {
    status,
    durationSeconds,
    error:
      recorderError,

    isRecording,

    startRecording,
    stopRecording,
    cancelRecording,
  } = useMediaRecorder();

  const {
    isSupported:
      recognitionSupported,

    interimTranscript,
    finalTranscript,

    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition();

  const [
    isTranscribing,
    setIsTranscribing,
  ] = useState(false);

  const finishInProgressReference =
    useRef(false);

  const liveTranscript =
    [
      finalTranscript,
      interimTranscript,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

  const finishRecording =
    useCallback(
      async (): Promise<void> => {
        if (
          finishInProgressReference.current ||
          !isRecording
        ) {
          return;
        }

        finishInProgressReference.current =
          true;

        stopListening();
        setIsTranscribing(true);

        try {
          const audioBlob =
            await stopRecording();

          const formData =
            new FormData();

          formData.append(
            "sessionId",
            sessionId,
          );

          formData.append(
            "languageHint",
            navigator.language ||
              "en-US",
          );

          formData.append(
            "audio",
            new File(
              [audioBlob],
              "voice-message.wav",
              {
                type:
                  "audio/wav",
              },
            ),
          );

          const response =
            await fetch(
              "/api/speech-to-text",
              {
                method: "POST",
                body: formData,
              },
            );

          const result =
            (await response.json()) as SpeechToTextApiResponse;

          if (
            !response.ok ||
            !result.success
          ) {
            if (
              liveTranscript
            ) {
              onTranscript(
                liveTranscript,
              );

              resetTranscript();
              return;
            }

            throw new Error(
              result.success
                ? "The recording could not be transcribed."
                : result.error,
            );
          }

          onTranscript(
            result.transcript,
          );

          resetTranscript();
        } catch (
          transcriptionError
        ) {
          if (
            liveTranscript
          ) {
            onTranscript(
              liveTranscript,
            );

            resetTranscript();
          } else {
            onError(
              transcriptionError instanceof
              Error
                ? transcriptionError.message
                : "The recording could not be transcribed.",
            );
          }
        } finally {
          finishInProgressReference.current =
            false;

          setIsTranscribing(false);
        }
      },
      [
        isRecording,
        liveTranscript,
        onError,
        onTranscript,
        resetTranscript,
        sessionId,
        stopListening,
        stopRecording,
      ],
    );

  useEffect(() => {
    if (
      isRecording &&
      durationSeconds >=
        MAX_VOICE_RECORDING_SECONDS
    ) {
      void finishRecording();
    }
  }, [
    durationSeconds,
    finishRecording,
    isRecording,
  ]);

  useEffect(() => {
    if (recorderError) {
      onError(recorderError);
    }
  }, [
    onError,
    recorderError,
  ]);

  async function handleStart():
    Promise<void> {
    if (
      disabled ||
      isTranscribing
    ) {
      return;
    }

    resetTranscript();
    onRecordingStart?.();

    try {
      await startRecording();

      if (
        recognitionSupported
      ) {
        startListening(
          navigator.language ||
            "en-US",
        );
      }
    } catch (
      recordingError
    ) {
      onError(
        recordingError instanceof
        Error
          ? recordingError.message
          : "The microphone could not be started.",
      );
    }
  }

  function handleCancel(): void {
    stopListening();
    cancelRecording();
    resetTranscript();
  }

  return (
    <div className="relative">
      {(isRecording ||
        status ===
          "requesting" ||
        status ===
          "stopping" ||
        isTranscribing) && (
        <div className="absolute bottom-[calc(100%+14px)] left-1/2 z-30 w-[min(88vw,340px)] -translate-x-1/2 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-2xl sm:left-0 sm:translate-x-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative flex size-11 items-center justify-center rounded-2xl bg-red-500/15 text-red-300">
                {isTranscribing ? (
                  <LoaderCircle className="size-5 animate-spin" />
                ) : (
                  <Mic className="size-5" />
                )}

                {isRecording && (
                  <span className="absolute -right-0.5 -top-0.5 size-3 animate-pulse rounded-full bg-red-400" />
                )}
              </div>

              <div>
                <p className="text-sm font-semibold text-white">
                  {isTranscribing
                    ? "Nova is transcribing…"
                    : status ===
                        "requesting"
                      ? "Opening microphone…"
                      : status ===
                          "stopping"
                        ? "Processing recording…"
                        : "Listening…"}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {formatDuration(
                    durationSeconds,
                  )}{" "}
                  /{" "}
                  {formatDuration(
                    MAX_VOICE_RECORDING_SECONDS,
                  )}
                </p>
              </div>
            </div>

            {isRecording && (
              <button
                type="button"
                onClick={
                  handleCancel
                }
                aria-label="Cancel voice recording"
                className="flex size-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="mt-4 flex h-10 items-center justify-center gap-1 overflow-hidden rounded-2xl bg-black/20 px-4">
            {Array.from(
              {
                length: 18,
              },
              (_, index) => (
                <span
                  key={index}
                  className="w-1 animate-pulse rounded-full bg-gradient-to-t from-violet-500 to-cyan-300"
                  style={{
                    height: `${
                      8 +
                      ((index * 13) %
                        26)
                    }px`,

                    animationDelay: `${
                      index * 45
                    }ms`,
                  }}
                />
              ),
            )}
          </div>

          <div className="mt-3 min-h-12 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
            <p className="text-xs leading-6 text-slate-300">
              {liveTranscript ||
                (recognitionSupported
                  ? "Start speaking. A live preview will appear here."
                  : "Start speaking. Gemini will transcribe the recording when you stop.")}
            </p>
          </div>

          {isRecording && (
            <button
              type="button"
              onClick={() => {
                void finishRecording();
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-sm font-semibold text-white"
            >
              <Square className="size-4 fill-current" />

              Stop and transcribe
            </button>
          )}

          {isTranscribing && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-violet-200">
              <Volume2 className="size-4" />

              Converting your voice into text
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        disabled={
          disabled ||
          isTranscribing ||
          status ===
            "requesting" ||
          status ===
            "stopping"
        }
        onClick={() => {
          if (isRecording) {
            void finishRecording();
          } else {
            void handleStart();
          }
        }}
        aria-label={
          isRecording
            ? "Stop voice recording"
            : "Start voice recording"
        }
        className={
          isRecording
            ? "flex size-10 items-center justify-center rounded-xl bg-red-500 text-white shadow-lg shadow-red-950/30 transition hover:bg-red-400"
            : "flex size-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-fuchsia-300 disabled:cursor-not-allowed disabled:opacity-35"
        }
      >
        {isTranscribing ||
        status ===
          "requesting" ||
        status ===
          "stopping" ? (
          <LoaderCircle className="size-5 animate-spin" />
        ) : isRecording ? (
          <Square className="size-4 fill-current" />
        ) : (
          <Mic className="size-5" />
        )}
      </button>
    </div>
  );
}