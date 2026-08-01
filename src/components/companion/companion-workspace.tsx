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
import { motion } from "framer-motion";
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

const quickPrompts = [
  "Introduce yourself in one sentence.",
  "Help me understand a coding problem.",
  "Give me a useful study tip.",
];

function createLine(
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

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

async function readResponseError(response: Response): Promise<string> {
  try {
    const result = (await response.json()) as { error?: string };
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
  const [showConversation, setShowConversation] = useState(true);

  const fileInputReference = useRef<HTMLInputElement | null>(null);
  const previewUrlReference = useRef<string | null>(null);
  const conversationEndReference = useRef<HTMLDivElement | null>(null);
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

  useEffect(() => {
    conversationEndReference.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [conversationLines, isSending]);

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
      return liveTranscript || "I am listening. Speak naturally...";
    }

    if (isTranscribing) {
      return "Converting your voice into text...";
    }

    if (isSending) {
      return "Thinking about your message...";
    }

    const latestAssistantLine = [...conversationLines]
      .reverse()
      .find((line) => line.role === "assistant");

    return (
      latestAssistantLine?.content ||
      `Hi, I am ${companionName}. Talk to me, type a message, or share a file.`
    );
  }, [
    companionName,
    conversationLines,
    isRecording,
    isSending,
    isTranscribing,
    liveTranscript,
  ]);

  function clearPreviewUrl(): void {
    if (!previewUrlReference.current) {
      return;
    }

    URL.revokeObjectURL(previewUrlReference.current);
    previewUrlReference.current = null;
  }

  function stopCompanionVoice(): void {
    speechPlayer.stop();
  }

  async function playCompanionReply(text: string): Promise<void> {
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
      cleanedText || `Please explain ${attachment?.name}.`;
    const temporaryLine = createLine("user", displayedUserText);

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
      setConversationLines((current) => [
        ...current,
        {
          id: result.assistantMessage.id,
          role: "assistant",
          content: result.assistantMessage.content,
          createdAt: result.assistantMessage.createdAt,
        },
      ]);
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
          : `${companionName} could not process the message.`,
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    await sendToCompanion({ text: input, attachment: pendingAttachment });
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
        new File([audioBlob], "violin-voice.wav", {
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

  function cancelVoiceConversation(): void {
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
        { method: "DELETE" },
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

  async function uploadFile(file: File): Promise<void> {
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
          result.success ? "The file could not be uploaded." : result.error,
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
  ): void {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (file) {
      void uploadFile(file);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#0b1020] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(167,139,250,0.24),transparent_30%),radial-gradient(circle_at_80%_20%,rgba(103,232,249,0.15),transparent_28%),radial-gradient(circle_at_48%_100%,rgba(244,114,182,0.15),transparent_34%),linear-gradient(135deg,#0b1020_0%,#17152f_48%,#0b1c28_100%)]" />
      <div className="pointer-events-none absolute -left-24 top-24 size-72 rounded-full bg-violet-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-10 size-80 rounded-full bg-cyan-300/10 blur-3xl" />

      <header className="relative z-30 border-b border-white/10 bg-[#0b1020]/65 px-4 py-4 backdrop-blur-2xl sm:px-6">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Return home"
              className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="size-5" />
            </Link>

            <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 shadow-lg shadow-violet-950/30">
              <Bot className="size-6" />
              <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-[#0b1020] bg-emerald-400" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-base font-bold sm:text-xl">
                {companionName}
              </h1>
              <p className="truncate text-xs text-slate-400">
                Your interactive anime AI companion
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowConversation((current) => !current)}
              className="hidden min-h-10 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/10 lg:inline-flex"
            >
              <MessageCircle className="size-4" />
              {showConversation ? "Hide chat" : "Show chat"}
            </button>

            <Link
              href="/camera"
              aria-label="Open camera AI"
              className="flex size-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-slate-300 transition hover:border-cyan-300/30 hover:bg-cyan-300/10 hover:text-cyan-100"
            >
              <Camera className="size-5" />
            </Link>

            <Link
              href="/chat"
              className="inline-flex min-h-10 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-3 text-sm font-semibold text-slate-200 transition hover:border-violet-300/30 hover:bg-violet-300/10 sm:px-4"
            >
              <MessageCircle className="size-4" />
              <span className="hidden sm:inline">Text chat</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100dvh-77px)] max-w-[1500px] gap-4 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_410px]">
        <motion.section
          layout
          className="relative min-h-[640px] overflow-hidden rounded-[2.25rem] border border-white/10 bg-white/[0.035] shadow-[0_35px_100px_rgba(0,0,0,0.28)] backdrop-blur-xl lg:min-h-[calc(100dvh-117px)]"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(255,255,255,0.11),transparent_26%),linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.01))]" />
          <div className="pointer-events-none absolute inset-x-[12%] bottom-[-25%] h-[52%] rounded-[50%] bg-gradient-to-r from-violet-400/10 via-fuchsia-300/10 to-cyan-300/10 blur-2xl" />

          <div className="absolute inset-0">
            <CompanionScene activity={activity} />
          </div>

          <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex items-center justify-between gap-3">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-[#11162a]/70 px-4 py-2 text-xs font-medium shadow-lg backdrop-blur-xl">
              <span
                className={
                  activity === "listening"
                    ? "size-2 animate-pulse rounded-full bg-cyan-300"
                    : activity === "thinking"
                      ? "size-2 animate-pulse rounded-full bg-amber-300"
                      : activity === "speaking"
                        ? "size-2 animate-pulse rounded-full bg-fuchsia-300"
                        : activity === "error"
                          ? "size-2 rounded-full bg-rose-400"
                          : "size-2 rounded-full bg-emerald-400"
                }
              />
              {statusLabel}
            </div>

            <div className="hidden rounded-full border border-white/10 bg-[#11162a]/55 px-4 py-2 text-[11px] text-slate-400 backdrop-blur-xl sm:block">
              Drag to rotate · Scroll to zoom
            </div>
          </div>

          <div className="absolute inset-x-3 bottom-3 z-20 sm:inset-x-6 sm:bottom-6">
            <div className="mx-auto max-w-3xl rounded-[1.75rem] border border-white/10 bg-[#11162a]/72 p-4 shadow-2xl backdrop-blur-2xl sm:p-5">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-violet-400/15 text-violet-200">
                  <Sparkles className="size-4" />
                </div>
                <p className="custom-scrollbar max-h-24 flex-1 overflow-y-auto whitespace-pre-wrap text-sm leading-6 text-slate-100 sm:text-base sm:leading-7">
                  {currentSubtitle}
                </p>
              </div>

              {isRecording && (
                <div className="mt-4 rounded-2xl border border-rose-300/15 bg-rose-400/[0.07] p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-rose-200">
                      Listening to you
                    </span>
                    <span className="text-slate-400">
                      {formatDuration(durationSeconds)} / {formatDuration(MAX_VOICE_RECORDING_SECONDS)}
                    </span>
                  </div>

                  <div className="mt-3 flex h-8 items-center justify-center gap-1 overflow-hidden">
                    {Array.from({ length: 30 }, (_, index) => (
                      <span
                        key={index}
                        className="w-1 animate-pulse rounded-full bg-gradient-to-t from-violet-500 via-fuchsia-400 to-cyan-300"
                        style={{
                          height: `${8 + ((index * 13) % 22)}px`,
                          animationDelay: `${index * 32}ms`,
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
                      onClick={() => void finishVoiceConversation()}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-rose-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-rose-950/25 transition hover:-translate-y-0.5 hover:bg-rose-400"
                    >
                      <Square className="size-4 fill-current" />
                      Stop and send
                    </button>

                    <button
                      type="button"
                      onClick={cancelVoiceConversation}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      <X className="size-4" />
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void startVoiceConversation()}
                    disabled={isSending || isTranscribing}
                    className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-8 py-3 text-sm font-bold text-white shadow-[0_15px_45px_rgba(139,92,246,0.35)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isTranscribing ? (
                      <LoaderCircle className="size-5 animate-spin" />
                    ) : (
                      <Mic className="size-5" />
                    )}
                    {isTranscribing ? "Transcribing..." : `Talk to ${companionName}`}
                  </button>
                )}

                {(speechPlayer.isSpeaking || speechPlayer.isPaused) && (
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
                      className="flex size-12 items-center justify-center rounded-full border border-fuchsia-300/25 bg-fuchsia-300/10 text-fuchsia-100 transition hover:bg-fuchsia-300/20"
                      aria-label={speechPlayer.isPaused ? "Resume voice" : "Pause voice"}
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
                      className="flex size-12 items-center justify-center rounded-full border border-rose-300/20 bg-rose-300/10 text-rose-100 transition hover:bg-rose-300/20"
                      aria-label="Stop voice"
                    >
                      <VolumeX className="size-5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </motion.section>

        {showConversation && (
          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex min-h-[640px] flex-col overflow-hidden rounded-[2.25rem] border border-white/10 bg-[#11162a]/72 shadow-2xl backdrop-blur-2xl lg:max-h-[calc(100dvh-117px)]"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="font-bold">Conversation</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Voice, text, images and documents
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[0.07] px-3 py-1.5 text-[11px] text-emerald-200">
                <span className="size-1.5 rounded-full bg-emerald-300" />
                Gemini connected
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-3 border-b border-rose-300/15 bg-rose-400/[0.08] px-4 py-3 text-xs text-rose-100">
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
                <div className="flex h-full min-h-60 items-center justify-center text-center">
                  <div className="max-w-xs">
                    <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-200">
                      <Bot className="size-7" />
                    </div>
                    <p className="mt-4 text-sm font-semibold">
                      Start naturally
                    </p>
                    <p className="mt-2 text-xs leading-6 text-slate-500">
                      Speak, type a message, or attach a file for {companionName} to understand.
                    </p>

                    <div className="mt-5 grid gap-2">
                      {quickPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => setInput(prompt)}
                          className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-xs text-slate-300 transition hover:border-violet-300/25 hover:bg-violet-300/[0.07]"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                conversationLines.map((line) => (
                  <div
                    key={line.id}
                    className={
                      line.role === "user"
                        ? "ml-auto max-w-[90%] rounded-3xl rounded-br-md bg-gradient-to-br from-violet-500 to-fuchsia-500 px-4 py-3 text-sm leading-6 text-white shadow-lg shadow-violet-950/15"
                        : "mr-auto max-w-[90%] rounded-3xl rounded-bl-md border border-white/10 bg-white/[0.055] px-4 py-3 text-sm leading-6 text-slate-200"
                    }
                  >
                    <p className="whitespace-pre-wrap break-words">
                      {line.content}
                    </p>
                  </div>
                ))
              )}

              {isSending && (
                <div className="mr-auto flex items-center gap-2 rounded-3xl rounded-bl-md border border-white/10 bg-white/[0.055] px-4 py-3 text-xs text-slate-400">
                  <LoaderCircle className="size-4 animate-spin text-violet-300" />
                  {companionName} is thinking...
                </div>
              )}

              <div ref={conversationEndReference} />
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
                <div className="mb-3 flex items-center gap-3 rounded-2xl border border-violet-300/15 bg-violet-300/[0.07] p-3">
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
                    onClick={() => void removeAttachment()}
                    className="flex size-8 items-center justify-center rounded-lg text-rose-300 transition hover:bg-rose-300/10"
                    aria-label="Remove attachment"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              )}

              <form
                onSubmit={(event) => void handleSubmit(event)}
                className="rounded-[1.6rem] border border-white/10 bg-black/15 p-2 transition focus-within:border-violet-300/30 focus-within:bg-black/20"
              >
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  rows={3}
                  maxLength={6000}
                  disabled={isSending}
                  placeholder={`Message ${companionName}...`}
                  className="custom-scrollbar max-h-36 min-h-20 w-full resize-none bg-transparent px-3 py-2 text-sm leading-6 text-white outline-none placeholder:text-slate-600"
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

                    <button
                      type="button"
                      onClick={() => void startVoiceConversation()}
                      disabled={isRecording || isSending || isTranscribing}
                      className="flex size-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-fuchsia-200 disabled:opacity-35"
                      aria-label="Start voice input"
                    >
                      <Mic className="size-5" />
                    </button>

                    <div className="ml-1 hidden items-center gap-1 text-[10px] text-slate-600 sm:flex">
                      <Volume2 className="size-3" />
                      Voice replies enabled
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      isSending ||
                      isUploading ||
                      (!input.trim() && !pendingAttachment)
                    }
                    className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-35"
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
          </motion.aside>
        )}
      </main>
    </div>
  );
}
