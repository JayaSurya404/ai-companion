"use client";

import {
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  Camera,
  FileUp,
  LoaderCircle,
  SendHorizontal,
  Smile,
  X,
} from "lucide-react";

import { AttachmentPreviewList } from "@/components/chat/attachment-preview";
import { VoiceRecorder } from "@/components/chat/voice-recorder";
import type {
  ChatAttachment,
} from "@/types/chat";
import {
  ACCEPTED_ATTACHMENT_EXTENSIONS,
  MAX_ATTACHMENTS_PER_MESSAGE,
} from "@/types/media";

interface ChatComposerProps {
  sessionId: string;

  value: string;

  attachments:
    ChatAttachment[];

  isSending: boolean;
  isUploading: boolean;

  onChange: (
    value: string,
  ) => void;

  onSend: () => void;

  onFilesSelected: (
    files: File[],
  ) => void;

  onRemoveAttachment: (
    attachmentId: string,
  ) => void;

  onVoiceError: (
    message: string,
  ) => void;

  onVoiceRecordingStart:
    () => void;
}

const emojis = [
  "😀",
  "😊",
  "😂",
  "😍",
  "🥰",
  "😎",
  "🤔",
  "👍",
  "👏",
  "🎉",
  "❤️",
  "🔥",
  "✨",
  "🙏",
  "💡",
  "🚀",
];

export function ChatComposer({
  sessionId,
  value,
  attachments,
  isSending,
  isUploading,
  onChange,
  onSend,
  onFilesSelected,
  onRemoveAttachment,
  onVoiceError,
  onVoiceRecordingStart,
}: ChatComposerProps) {
  const textareaReference =
    useRef<HTMLTextAreaElement | null>(
      null,
    );

  const fileInputReference =
    useRef<HTMLInputElement | null>(
      null,
    );

  const [
    isEmojiPanelOpen,
    setIsEmojiPanelOpen,
  ] = useState(false);

  const canSend =
    Boolean(value.trim()) ||
    attachments.length > 0;

  const attachmentLimitReached =
    attachments.length >=
    MAX_ATTACHMENTS_PER_MESSAGE;

  useEffect(() => {
    const textarea =
      textareaReference.current;

    if (!textarea) {
      return;
    }

    textarea.style.height =
      "0px";

    textarea.style.height = `${Math.min(
      textarea.scrollHeight,
      150,
    )}px`;
  }, [value]);

  function handleSubmit(
    event:
      FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      !canSend ||
      isSending ||
      isUploading
    ) {
      return;
    }

    setIsEmojiPanelOpen(false);
    onSend();
  }

  function handleKeyDown(
    event:
      KeyboardEvent<HTMLTextAreaElement>,
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      if (
        canSend &&
        !isSending &&
        !isUploading
      ) {
        setIsEmojiPanelOpen(
          false,
        );

        onSend();
      }
    }
  }

  function handleFileSelection(
    event:
      ChangeEvent<HTMLInputElement>,
  ) {
    const selectedFiles =
      Array.from(
        event.target.files ||
          [],
      );

    if (
      selectedFiles.length > 0
    ) {
      onFilesSelected(
        selectedFiles,
      );
    }

    event.target.value = "";
  }

  function addEmoji(
    emoji: string,
  ) {
    onChange(
      `${value}${emoji}`,
    );

    textareaReference.current?.focus();
  }

  function addVoiceTranscript(
    transcript: string,
  ) {
    const nextValue =
      value.trim()
        ? `${value.trim()} ${transcript}`
        : transcript;

    onChange(nextValue);

    requestAnimationFrame(
      () => {
        textareaReference.current?.focus();
      },
    );
  }

  return (
    <div className="border-t border-white/10 bg-slate-950/75 px-3 py-3 backdrop-blur-2xl sm:px-5 sm:py-4">
      <form
        onSubmit={handleSubmit}
        className="relative mx-auto max-w-4xl"
      >
        <input
          ref={
            fileInputReference
          }
          type="file"
          multiple
          accept={
            ACCEPTED_ATTACHMENT_EXTENSIONS
          }
          onChange={
            handleFileSelection
          }
          className="hidden"
        />

        {isEmojiPanelOpen && (
          <div className="absolute bottom-[calc(100%+12px)] left-0 z-20 w-72 rounded-2xl border border-white/10 bg-slate-900/95 p-3 shadow-2xl shadow-black/40 backdrop-blur-2xl">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-300">
                Select emoji
              </p>

              <button
                type="button"
                onClick={() =>
                  setIsEmojiPanelOpen(
                    false,
                  )
                }
                aria-label="Close emoji selector"
                className="flex size-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-8 gap-1">
              {emojis.map(
                (emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() =>
                      addEmoji(
                        emoji,
                      )
                    }
                    className="flex size-8 items-center justify-center rounded-lg text-lg transition hover:bg-white/10"
                  >
                    {emoji}
                  </button>
                ),
              )}
            </div>
          </div>
        )}

        <div className="rounded-3xl border border-white/10 bg-white/[0.045] p-2 shadow-xl shadow-black/20 transition focus-within:border-violet-400/40 focus-within:bg-white/[0.06]">
          {(attachments.length >
            0 ||
            isUploading) && (
            <div className="px-2 pb-2 pt-1">
              <AttachmentPreviewList
                attachments={
                  attachments
                }
                variant="composer"
                onRemove={
                  onRemoveAttachment
                }
              />

              {isUploading && (
                <div className="mt-2 flex items-center gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-xs text-violet-100">
                  <LoaderCircle className="size-4 animate-spin" />

                  Uploading
                  attachment…
                </div>
              )}
            </div>
          )}

          <textarea
            ref={
              textareaReference
            }
            value={value}
            onChange={(event) =>
              onChange(
                event.target.value,
              )
            }
            onKeyDown={
              handleKeyDown
            }
            disabled={isSending}
            rows={1}
            maxLength={6_000}
            placeholder={
              attachments.length >
              0
                ? "Ask something about the attachment..."
                : "Message Nova..."
            }
            className="custom-scrollbar block max-h-[150px] min-h-12 w-full resize-none bg-transparent px-3 py-3 text-sm leading-6 text-white outline-none placeholder:text-slate-500 disabled:opacity-60 sm:text-[15px]"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setIsEmojiPanelOpen(
                    (current) =>
                      !current,
                  )
                }
                aria-label="Open emoji selector"
                className="flex size-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-yellow-300"
              >
                <Smile className="size-5" />
              </button>

              <button
                type="button"
                disabled={
                  isUploading ||
                  attachmentLimitReached
                }
                onClick={() =>
                  fileInputReference.current?.click()
                }
                aria-label="Upload images or files"
                title={
                  attachmentLimitReached
                    ? `Maximum ${MAX_ATTACHMENTS_PER_MESSAGE} attachments`
                    : "Upload image or file"
                }
                className="flex size-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-violet-300 disabled:cursor-not-allowed disabled:opacity-35"
              >
                {isUploading ? (
                  <LoaderCircle className="size-5 animate-spin" />
                ) : (
                  <FileUp className="size-5" />
                )}
              </button>

              <Link
                href="/camera"
                aria-label="Open camera"
                className="flex size-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-cyan-300"
              >
                <Camera className="size-5" />
              </Link>

              <VoiceRecorder
                sessionId={
                  sessionId
                }
                disabled={
                  isSending ||
                  isUploading ||
                  !sessionId
                }
                onTranscript={
                  addVoiceTranscript
                }
                onError={
                  onVoiceError
                }
                onRecordingStart={
                  onVoiceRecordingStart
                }
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-[10px] text-slate-600 sm:block">
                Enter to send
              </span>

              <button
                type="submit"
                disabled={
                  isSending ||
                  isUploading ||
                  !canSend
                }
                aria-label="Send message"
                className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
              >
                {isSending ? (
                  <LoaderCircle className="size-5 animate-spin" />
                ) : (
                  <SendHorizontal className="size-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-2 text-center text-[10px] leading-4 text-slate-600 sm:text-xs">
          Type or speak your
          message. Verify important
          AI responses.
        </p>
      </form>
    </div>
  );
}