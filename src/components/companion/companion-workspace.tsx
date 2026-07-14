"use client";

import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  Camera,
  CircleAlert,
  FileText,
  FileUp,
  ImageIcon,
  LoaderCircle,
  MessageCircle,
  Mic,
  Pause,
  Play,
  SendHorizontal,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import { CompanionScene } from "@/components/companion/companion-scene";
import { useMediaRecorder } from "@/hooks/use-media-recorder";
import { useSpeechPlayer } from "@/hooks/use-speech-player";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { getOrCreateBrowserSessionId } from "@/lib/browser-session";
import type {
  ChatApiResponse,
  ChatAttachment,
  SpeechToTextApiResponse,
  UploadApiResponse,
} from "@/types/chat";
import type {
  CompanionActivity,
  CompanionConversationLine,
} from "@/types/companion";
import {
  ACCEPTED_ATTACHMENT_EXTENSIONS,
  CLIENT_MAX_UPLOAD_SIZE_MB,
  MAX_VOICE_RECORDING_SECONDS,
} from "@/types/media";

function createLocalLine(
  role: "user" | "assistant",
  content: string,
): CompanionConversationLine {
  return {
    id: `${role}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    role,
    content,
    createdAt: new Date().toISOString(),
  };
}

function formatRecordingTime(
  seconds: number,
): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

async function readResponseError(
  response: Response,
): Promise<string> {
  try {
    const result = (await response.json()) as {
      error?: string;
    };

    return result.error || "The request could not be completed.";
  } catch {
    return "The request could not be completed.";
  }
}

export function CompanionWorkspace() {
  const companionName =
    process.env.NEXT_PUBLIC_COMPANION_NAME?.trim() || "Violin";

  const [sessionId, setSessionId] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [conversationLines, setConversationLines] = useState<
    CompanionConversationLine[]
  >([]);
  const [pendingAttachment, setPendingAttachment] =
    useState<ChatAttachment | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const fileInputReference = useRef<HTMLInputElement | null>(null);
  const previewUrlReference = useRef<string | null>(null);
  const finishingRecordingReference = useRef(false);

  const {
    durationSeconds,
    isRecording,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useMediaRecorder();

  const {
    isSupported: recognitionSupported,
    interimTranscript,
    finalTranscript,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition();

  const speechPlayer = useSpeechPlayer();

  const liveTranscript = [finalTranscript, interimTranscript]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  useEffect(() => {
    setSessionId(getOrCreateBrowserSessionId());

    return () => {
      if (previewUrlReference.current) {
        URL.revokeObjectURL(previewUrlReference.current);
      }
    };
  }, []);

  const activity = useMemo<CompanionActivity>(() => {
    if (errorMessage) {
      return "error";
    }

    if (isRecording) {
      return "listening";
    }

    if (isTranscribing || isSending || speechPlayer.isLoading) {
      return "thinking";
    }

    if (speechPlayer.isSpeaking && !speechPlayer.isPaused) {
      return "speaking";
    }

    return "idle";
  }, [
    errorMessage,
    isRecording,
    isSending,
    isTranscribing,
    speechPlayer.isLoading,
    speechPlayer.isPaused,
    speechPlayer.isSpeaking,
  ]);

  const statusLabel = useMemo(() => {
    switch (activity) {
      case "listening":
        return `${companionName} is listening`;
      case "thinking":
        return `${companionName} is thinking`;
      case "speaking":
        return `${companionName} is speaking`;
      case "error":
        return `${companionName} needs attention`;
      default:
        return `${companionName} is ready`;
    }
  }, [activity, companionName]);

  const currentSubtitle = useMemo(() => {
    if (isRecording) {
      return liveTranscript || `Listening to your voice…`;
    }

    if (isTranscribing) {
      return "Converting your voice into text…";
    }

    if (isSending) {
      return "Thinking about your message…";
    }

    const latestAssistantLine = [...conversationLines]
      .reverse()
      .find((line) => line.role === "assistant");

    return (
      latestAssistantLine?.content ||
      `Hello! I’m ${companionName}. I’m your cute AI companion. Speak or type a message to begin.`
    );
  }, [
    companionName,
    conversationLines,
    isRecording,
    isSending,
    isTranscribing,
    liveTranscript,
  ]);

  function clearPreviewUrl() {
    if (previewUrlReference.current) {
      URL.revokeObjectURL(previewUrlReference.current);
      previewUrlReference.current = null;
    }
  }

  function stopCompanionVoice() {
    speechPlayer.stop();
  }

  async function playCompanionReply(
    text: string,
  ): Promise<void> {
    stopCompanionVoice();

    try {
      await speechPlayer.play(text);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : `${companionName}'s voice could not be played.`,
      );
    }
  }

  async function sendToCompanion({
    text,
    attachment,
  }: {
    text: string;
    attachment: ChatAttachment | null;
  }): Promise<void> {
    const cleanedText = text.trim();

    if ((!cleanedText && !attachment) || !sessionId || isSending) {
      return;
    }

    stopCompanionVoice();
    setErrorMessage("");
    setIsSending(true);

    const displayedUserText =
      cleanedText || `Please analyze ${attachment?.name}.`;

    const temporaryLine = createLocalLine("user", displayedUserText);

    setConversationLines((current) => [...current, temporaryLine]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          conversationId,
          message: cleanedText,
          attachmentIds: attachment ? [attachment.id] : [],
        }),
      });

      const result = (await response.json()) as ChatApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.success
            ? `${companionName} could not answer the message.`
            : result.error,
        );
      }

      setConversationId(result.conversation.id);

      const assistantLine: CompanionConversationLine = {
        id: result.assistantMessage.id,
        role: "assistant",
        content: result.assistantMessage.content,
        createdAt: result.assistantMessage.createdAt,
      };

      setConversationLines((current) => [...current, assistantLine]);
      setInput("");

      if (attachment) {
        clearPreviewUrl();
        setPendingAttachment(null);
      }

      void playCompanionReply(result.assistantMessage.content);
    } catch (error) {
      setConversationLines((current) =>
        current.filter((line) => line.id !== temporaryLine.id),
      );

      setInput(cleanedText);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : `${companionName} could not process your message.`,
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    await sendToCompanion({
      text: input,
      attachment: pendingAttachment,
    });
  }

  async function startVoiceConversation(): Promise<void> {
    if (isSending || isTranscribing) {
      return;
    }

    stopCompanionVoice();
    setErrorMessage("");
    resetTranscript();

    try {
      await startRecording();

      if (recognitionSupported) {
        startListening(navigator.language || "en-US");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The microphone could not be started.",
      );
    }
  }

  async function finishVoiceConversation(): Promise<void> {
    if (finishingRecordingReference.current || !isRecording) {
      return;
    }

    finishingRecordingReference.current = true;

    stopListening();
    setIsTranscribing(true);
    setErrorMessage("");

    try {
      const audioBlob = await stopRecording();

      const formData = new FormData();
      formData.append("sessionId", sessionId);
      formData.append("languageHint", navigator.language || "en-US");
      formData.append(
        "audio",
        new File([audioBlob], "companion-voice.wav", {
          type: "audio/wav",
        }),
      );

      const response = await fetch("/api/speech-to-text", {
        method: "POST",
        body: formData,
      });

      const result = (await response.json()) as SpeechToTextApiResponse;

      let transcript = "";

      if (response.ok && result.success) {
        transcript = result.transcript;
      } else if (liveTranscript) {
        transcript = liveTranscript;
      } else {
        throw new Error(
          result.success
            ? "The recording could not be transcribed."
            : result.error,
        );
      }

      resetTranscript();

      await sendToCompanion({
        text: transcript,
        attachment: pendingAttachment,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The recording could not be transcribed.",
      );
    } finally {
      finishingRecordingReference.current = false;
      setIsTranscribing(false);
    }
  }

  useEffect(() => {
    if (
      isRecording &&
      durationSeconds >= MAX_VOICE_RECORDING_SECONDS
    ) {
      void finishVoiceConversation();
    }
  }, [durationSeconds, isRecording]);

  function cancelVoiceConversation() {
    stopListening();
    cancelRecording();
    resetTranscript();
  }

  async function removeAttachment(): Promise<void> {
    if (!pendingAttachment || !sessionId) {
      return;
    }

    const attachment = pendingAttachment;

    setPendingAttachment(null);
    clearPreviewUrl();

    try {
      const response = await fetch(
        `/api/upload?uploadId=${encodeURIComponent(
          attachment.id,
        )}&sessionId=${encodeURIComponent(sessionId)}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error(await readResponseError(response));
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The attachment could not be removed.",
      );
    }
  }

  async function uploadFile(
    file: File,
  ): Promise<void> {
    if (!sessionId || isUploading) {
      return;
    }

    const maximumSize = CLIENT_MAX_UPLOAD_SIZE_MB * 1024 * 1024;

    if (file.size > maximumSize) {
      setErrorMessage(
        `${file.name} exceeds ${CLIENT_MAX_UPLOAD_SIZE_MB} MB.`,
      );
      return;
    }

    if (pendingAttachment) {
      await removeAttachment();
    }

    setIsUploading(true);
    setErrorMessage("");

    try {
      const formData = new FormData();
      formData.append("sessionId", sessionId);
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const result = (await response.json()) as UploadApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.success
            ? "The file could not be uploaded."
            : result.error,
        );
      }

      clearPreviewUrl();

      let previewUrl: string | undefined;

      if (result.attachment.kind === "image") {
        previewUrl = URL.createObjectURL(file);
        previewUrlReference.current = previewUrl;
      }

      setPendingAttachment({
        ...result.attachment,
        previewUrl,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The file could not be uploaded.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleFileSelection(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (file) {
      void uploadFile(file);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-slate-950 text-white">
      <div className="site-grid-background pointer-events-none absolute inset-0 opacity-50" />
      <div className="pointer-events-none absolute -left-40 top-0 size-[480px] rounded-full bg-violet-600/15 blur-[130px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 size-[480px] rounded-full bg-cyan-500/10 blur-[130px]" />

      <header className="relative z-30 border-b border-white/10 bg-slate-950/75 px-4 py-4 backdrop-blur-2xl sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Return home"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="size-5" />
            </Link>

            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500">
              <Bot className="size-6 text-white" />
            </div>

            <div className="min-w-0">
              <h1 className="font-display truncate text-base font-bold sm:text-xl">
                {companionName} 3D Companion
              </h1>

              <p className="text-xs text-emerald-300">{statusLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/camera"
              className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-cyan-400/30 hover:bg-cyan-400/10 hover:text-cyan-200"
              aria-label="Open camera AI"
            >
              <Camera className="size-5" />
            </Link>

            <Link
              href="/chat"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 text-sm font-semibold text-slate-200 transition hover:border-violet-400/30 hover:bg-violet-400/10 sm:px-4"
            >
              <MessageCircle className="size-4" />
              <span className="hidden sm:inline">Normal chat</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100dvh-77px)] max-w-7xl gap-5 p-3 sm:p-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(340px,0.6fr)]">
        <section className="relative min-h-[520px] overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-b from-violet-950/25 via-slate-950/40 to-cyan-950/20 shadow-2xl shadow-black/30 lg:min-h-[calc(100dvh-117px)]">
          <div className="absolute inset-0">
            <CompanionScene activity={activity} />
          </div>

          <div className="pointer-events-none absolute inset-x-4 top-4 z-10 flex justify-center">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-4 py-2 text-xs text-white backdrop-blur-xl">
              <span
                className={
                  activity === "listening"
                    ? "size-2 animate-pulse rounded-full bg-cyan-300"
                    : activity === "thinking"
                      ? "size-2 animate-pulse rounded-full bg-amber-300"
                      : activity === "speaking"
                        ? "size-2 animate-pulse rounded-full bg-fuchsia-300"
                        : activity === "error"
                          ? "size-2 rounded-full bg-red-400"
                          : "size-2 rounded-full bg-emerald-400"
                }
              />

              {statusLabel}
            </div>
          </div>

          <div className="absolute inset-x-3 bottom-3 z-20 sm:inset-x-6 sm:bottom-6">
            <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-black/55 p-4 shadow-2xl backdrop-blur-2xl sm:p-5">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-1 size-4 shrink-0 text-violet-300" />
                <p className="max-h-28 overflow-y-auto whitespace-pre-wrap text-sm leading-6 text-slate-100 sm:text-base sm:leading-7">
                  {currentSubtitle}
                </p>
              </div>

              {isRecording && (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-red-300">Recording</span>
                    <span className="text-slate-400">
                      {formatRecordingTime(durationSeconds)} /{" "}
                      {formatRecordingTime(MAX_VOICE_RECORDING_SECONDS)}
                    </span>
                  </div>

                  <div className="mt-3 flex h-8 items-center justify-center gap-1 overflow-hidden rounded-xl bg-red-500/5">
                    {Array.from({ length: 28 }, (_, index) => (
                      <span
                        key={index}
                        className="w-1 animate-pulse rounded-full bg-gradient-to-t from-fuchsia-500 to-cyan-300"
                        style={{
                          height: `${7 + ((index * 11) % 22)}px`,
                          animationDelay: `${index * 35}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                {isRecording ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        void finishVoiceConversation();
                      }}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-950/30 transition hover:bg-red-400"
                    >
                      <Square className="size-4 fill-current" />
                      Stop and send
                    </button>

                    <button
                      type="button"
                      onClick={cancelVoiceConversation}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      <X className="size-4" />
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      void startVoiceConversation();
                    }}
                    disabled={isSending || isTranscribing}
                    className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-7 py-3 text-sm font-bold text-white shadow-[0_15px_40px_rgba(139,92,246,0.4)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isTranscribing ? (
                      <LoaderCircle className="size-5 animate-spin" />
                    ) : (
                      <Mic className="size-5" />
                    )}

                    {isTranscribing ? "Transcribing…" : `Talk to ${companionName}`}
                  </button>
                )}

                {speechPlayer.isSpeaking || speechPlayer.isPaused ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (speechPlayer.isPaused) {
                          speechPlayer.resume();
                        } else {
                          speechPlayer.pause();
                        }
                      }}
                      className="flex size-12 items-center justify-center rounded-full border border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-100 transition hover:bg-fuchsia-500/25"
                      aria-label={
                        speechPlayer.isPaused
                          ? `Resume ${companionName} voice`
                          : `Pause ${companionName} voice`
                      }
                    >
                      {speechPlayer.isPaused ? (
                        <Play className="size-5" />
                      ) : (
                        <Pause className="size-5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={stopCompanionVoice}
                      className="flex size-12 items-center justify-center rounded-full border border-red-400/25 bg-red-500/10 text-red-200 transition hover:bg-red-500/20"
                      aria-label={`Stop ${companionName} voice`}
                    >
                      <VolumeX className="size-5" />
                    </button>
                  </>
                ) : (
                  <div className="flex size-12 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-500">
                    <Volume2 className="size-5" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <aside className="flex min-h-[520px] flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.035] shadow-2xl shadow-black/20 backdrop-blur-2xl lg:max-h-[calc(100dvh-117px)]">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-display font-bold">Conversation</h2>
            <p className="mt-1 text-xs text-slate-500">
              Voice and text messages are saved in the same Gemini chat history.
            </p>
          </div>

          {errorMessage && (
            <div className="flex items-start gap-3 border-b border-red-400/20 bg-red-500/10 px-4 py-3 text-xs text-red-100">
              <CircleAlert className="mt-0.5 size-4 shrink-0" />

              <p className="flex-1 leading-5">{errorMessage}</p>

              <button
                type="button"
                onClick={() => setErrorMessage("")}
                aria-label="Close error"
              >
                <X className="size-4" />
              </button>
            </div>
          )}

          <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            {conversationLines.length === 0 ? (
              <div className="flex h-full min-h-52 items-center justify-center text-center">
                <div>
                  <Bot className="mx-auto size-9 text-violet-300" />

                  <p className="mt-4 text-sm font-semibold">
                    Start a conversation
                  </p>

                  <p className="mx-auto mt-2 max-w-xs text-xs leading-6 text-slate-500">
                    Press Talk to {companionName}, type a message or attach a file.
                  </p>
                </div>
              </div>
            ) : (
              conversationLines.map((line) => (
                <div
                  key={line.id}
                  className={
                    line.role === "user"
                      ? "ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-gradient-to-br from-violet-600 to-fuchsia-600 px-4 py-3 text-sm leading-6 text-white"
                      : "mr-auto max-w-[88%] rounded-2xl rounded-bl-md border border-white/10 bg-white/5 px-4 py-3 text-sm leading-6 text-slate-200"
                  }
                >
                  <p className="whitespace-pre-wrap break-words">
                    {line.content}
                  </p>
                </div>
              ))
            )}

            {isSending && (
              <div className="mr-auto flex items-center gap-2 rounded-2xl rounded-bl-md border border-white/10 bg-white/5 px-4 py-3 text-xs text-slate-400">
                <LoaderCircle className="size-4 animate-spin text-violet-300" />
                {companionName} is thinking…
              </div>
            )}
          </div>

          <div className="border-t border-white/10 p-3 sm:p-4">
            <input
              ref={fileInputReference}
              type="file"
              accept={ACCEPTED_ATTACHMENT_EXTENSIONS}
              onChange={handleFileSelection}
              className="hidden"
            />

            {pendingAttachment && (
              <div className="mb-3 flex items-center gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/10 p-3">
                {pendingAttachment.kind === "image" ? (
                  pendingAttachment.previewUrl ? (
                    <div
                      className="size-12 shrink-0 rounded-xl bg-cover bg-center"
                      style={{
                        backgroundImage: `url("${pendingAttachment.previewUrl}")`,
                      }}
                    />
                  ) : (
                    <ImageIcon className="size-5 text-violet-200" />
                  )
                ) : (
                  <FileText className="size-5 shrink-0 text-violet-200" />
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">
                    {pendingAttachment.name}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Ready to send
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void removeAttachment();
                  }}
                  className="flex size-8 items-center justify-center rounded-lg text-red-300 transition hover:bg-red-500/15"
                  aria-label="Remove attachment"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            )}

            <form
              onSubmit={(event) => {
                void handleSubmit(event);
              }}
              className="rounded-3xl border border-white/10 bg-black/20 p-2 focus-within:border-violet-400/40"
            >
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={2}
                maxLength={6_000}
                disabled={isSending}
                placeholder={`Type a message to ${companionName}...`}
                className="custom-scrollbar max-h-32 min-h-16 w-full resize-none bg-transparent px-3 py-2 text-sm leading-6 text-white outline-none placeholder:text-slate-600"
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => fileInputReference.current?.click()}
                    disabled={isUploading || isSending}
                    className="flex size-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-violet-200 disabled:opacity-35"
                    aria-label="Upload a file"
                  >
                    {isUploading ? (
                      <LoaderCircle className="size-5 animate-spin" />
                    ) : (
                      <FileUp className="size-5" />
                    )}
                  </button>

                  <Link
                    href="/camera"
                    className="flex size-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-cyan-200"
                    aria-label="Open camera"
                  >
                    <Camera className="size-5" />
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={
                    isSending || isUploading || (!input.trim() && !pendingAttachment)
                  }
                  className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 text-white shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="Send message"
                >
                  {isSending ? (
                    <LoaderCircle className="size-5 animate-spin" />
                  ) : (
                    <SendHorizontal className="size-5" />
                  )}
                </button>
              </div>
            </form>
          </div>
        </aside>
      </main>
    </div>
  );
}