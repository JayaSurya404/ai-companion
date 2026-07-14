"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  CircleAlert,
  Info,
  Volume2,
  X,
} from "lucide-react";

import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatHeader } from "@/components/chat/chat-header";
import { ChatMessageList } from "@/components/chat/chat-message-list";
import { ConversationSidebar } from "@/components/chat/conversation-sidebar";
import { useSpeechPlayer } from "@/hooks/use-speech-player";
import { getOrCreateBrowserSessionId } from "@/lib/browser-session";
import type {
  ChatApiResponse,
  ChatAttachment,
  ChatMessage,
  ConversationHistoryResponse,
  ConversationMessagesResponse,
  ConversationSummary,
  UploadApiResponse,
} from "@/types/chat";
import {
  CLIENT_MAX_UPLOAD_SIZE_MB,
  MAX_ATTACHMENTS_PER_MESSAGE,
  type MessageSpeechState,
} from "@/types/media";

const VOICE_PREFERENCE_KEY =
  "ai-companion-auto-voice";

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

export function ChatLayout() {
  const [sessionId, setSessionId] =
    useState("");

  const [
    conversations,
    setConversations,
  ] = useState<
    ConversationSummary[]
  >([]);

  const [
    selectedConversationId,
    setSelectedConversationId,
  ] = useState<
    string | null
  >(null);

  const [
    messages,
    setMessages,
  ] = useState<
    ChatMessage[]
  >([]);

  const [
    pendingAttachments,
    setPendingAttachments,
  ] = useState<
    ChatAttachment[]
  >([]);

  const previewUrlsReference =
    useRef<Set<string>>(
      new Set(),
    );

  const [draft, setDraft] =
    useState("");

  const [
    isSending,
    setIsSending,
  ] = useState(false);

  const [
    isUploading,
    setIsUploading,
  ] = useState(false);

  const [
    isLoadingConversations,
    setIsLoadingConversations,
  ] = useState(true);

  const [
    isLoadingMessages,
    setIsLoadingMessages,
  ] = useState(false);

  const [
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
  ] = useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const [
    noticeMessage,
    setNoticeMessage,
  ] = useState("");

  const [
    voiceRepliesEnabled,
    setVoiceRepliesEnabled,
  ] = useState(false);

  const [
    speakingMessageId,
    setSpeakingMessageId,
  ] = useState<
    string | null
  >(null);

  const speechPlayer =
    useSpeechPlayer({
      onEnded: () => {
        setSpeakingMessageId(
          null,
        );
      },
    });

  useEffect(() => {
    const savedPreference =
      window.localStorage.getItem(
        VOICE_PREFERENCE_KEY,
      );

    setVoiceRepliesEnabled(
      savedPreference ===
        "true",
    );
  }, []);

  useEffect(() => {
    return () => {
      previewUrlsReference.current.forEach(
        (previewUrl) => {
          URL.revokeObjectURL(
            previewUrl,
          );
        },
      );

      previewUrlsReference.current.clear();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initializeChat() {
      const browserSessionId =
        getOrCreateBrowserSessionId();

      if (cancelled) {
        return;
      }

      setSessionId(
        browserSessionId,
      );

      setIsLoadingConversations(
        true,
      );

      try {
        const response =
          await fetch(
            `/api/history?sessionId=${encodeURIComponent(
              browserSessionId,
            )}`,
            {
              cache:
                "no-store",
            },
          );

        if (!response.ok) {
          throw new Error(
            await readErrorMessage(
              response,
            ),
          );
        }

        const result =
          (await response.json()) as ConversationHistoryResponse;

        if (cancelled) {
          return;
        }

        setConversations(
          result.conversations,
        );

        const latestConversation =
          result
            .conversations[0];

        if (
          latestConversation
        ) {
          setSelectedConversationId(
            latestConversation.id,
          );

          setIsLoadingMessages(
            true,
          );

          const messageResponse =
            await fetch(
              `/api/history/${latestConversation.id}?sessionId=${encodeURIComponent(
                browserSessionId,
              )}`,
              {
                cache:
                  "no-store",
              },
            );

          if (
            !messageResponse.ok
          ) {
            throw new Error(
              await readErrorMessage(
                messageResponse,
              ),
            );
          }

          const messageResult =
            (await messageResponse.json()) as ConversationMessagesResponse;

          if (!cancelled) {
            setMessages(
              messageResult.messages,
            );
          }
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof
            Error
              ? error.message
              : "Chat history could not be loaded.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingConversations(
            false,
          );

          setIsLoadingMessages(
            false,
          );
        }
      }
    }

    void initializeChat();

    return () => {
      cancelled = true;
    };
  }, []);

  function revokePreview(
    previewUrl?: string,
  ) {
    if (!previewUrl) {
      return;
    }

    URL.revokeObjectURL(
      previewUrl,
    );

    previewUrlsReference.current.delete(
      previewUrl,
    );
  }

  function clearPendingAttachments() {
    pendingAttachments.forEach(
      (attachment) => {
        revokePreview(
          attachment.previewUrl,
        );
      },
    );

    setPendingAttachments([]);
  }

  function stopSpeech() {
    speechPlayer.stop();

    setSpeakingMessageId(
      null,
    );
  }

  async function speakMessage(
    message: ChatMessage,
  ): Promise<void> {
    if (
      message.role !==
        "assistant" ||
      !message.content.trim()
    ) {
      return;
    }

    if (
      speakingMessageId ===
      message.id
    ) {
      if (
        speechPlayer.isPaused
      ) {
        speechPlayer.resume();
      } else if (
        speechPlayer.isSpeaking
      ) {
        speechPlayer.pause();
      }

      return;
    }

    stopSpeech();

    setSpeakingMessageId(
      message.id,
    );

    try {
      await speechPlayer.play(
        message.content,
      );
    } catch (error) {
      setSpeakingMessageId(
        null,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Nova's voice could not be played.",
      );
    }
  }

  function getMessageSpeechState(
    messageId: string,
  ): MessageSpeechState {
    if (
      speakingMessageId !==
      messageId
    ) {
      return "idle";
    }

    if (
      speechPlayer.isLoading
    ) {
      return "loading";
    }

    if (
      speechPlayer.isPaused
    ) {
      return "paused";
    }

    if (
      speechPlayer.isSpeaking
    ) {
      return "speaking";
    }

    return "idle";
  }

  async function loadConversation(
    conversationId: string,
  ) {
    if (!sessionId) {
      return;
    }

    stopSpeech();
    clearPendingAttachments();

    setSelectedConversationId(
      conversationId,
    );

    setIsMobileSidebarOpen(
      false,
    );

    setIsLoadingMessages(
      true,
    );

    setErrorMessage("");
    setNoticeMessage("");

    try {
      const response =
        await fetch(
          `/api/history/${conversationId}?sessionId=${encodeURIComponent(
            sessionId,
          )}`,
          {
            cache:
              "no-store",
          },
        );

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
          ),
        );
      }

      const result =
        (await response.json()) as ConversationMessagesResponse;

      setMessages(
        result.messages,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The conversation could not be loaded.",
      );
    } finally {
      setIsLoadingMessages(
        false,
      );
    }
  }

  function createNewConversation() {
    stopSpeech();
    clearPendingAttachments();

    setSelectedConversationId(
      null,
    );

    setMessages([]);
    setDraft("");
    setErrorMessage("");
    setNoticeMessage("");

    setIsMobileSidebarOpen(
      false,
    );
  }

  async function deleteConversation(
    conversationId: string,
  ) {
    if (!sessionId) {
      return;
    }

    const conversation =
      conversations.find(
        (item) =>
          item.id ===
          conversationId,
      );

    const confirmed =
      window.confirm(
        `Delete "${
          conversation?.title ||
          "this conversation"
        }"?`,
      );

    if (!confirmed) {
      return;
    }

    setErrorMessage("");

    try {
      const response =
        await fetch(
          `/api/history/${conversationId}?sessionId=${encodeURIComponent(
            sessionId,
          )}`,
          {
            method:
              "DELETE",
          },
        );

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
          ),
        );
      }

      setConversations(
        (current) =>
          current.filter(
            (item) =>
              item.id !==
              conversationId,
          ),
      );

      if (
        selectedConversationId ===
        conversationId
      ) {
        createNewConversation();
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The conversation could not be deleted.",
      );
    }
  }

  async function uploadFiles(
    selectedFiles: File[],
  ) {
    if (
      !sessionId ||
      isUploading
    ) {
      return;
    }

    const availableSlots =
      MAX_ATTACHMENTS_PER_MESSAGE -
      pendingAttachments.length;

    if (
      availableSlots <= 0
    ) {
      setErrorMessage(
        `A message can contain a maximum of ${MAX_ATTACHMENTS_PER_MESSAGE} attachments.`,
      );

      return;
    }

    const filesToUpload =
      selectedFiles.slice(
        0,
        availableSlots,
      );

    if (
      selectedFiles.length >
      availableSlots
    ) {
      setNoticeMessage(
        `Only ${availableSlots} more attachment${
          availableSlots === 1
            ? ""
            : "s"
        } can be added.`,
      );
    }

    const maximumSize =
      CLIENT_MAX_UPLOAD_SIZE_MB *
      1024 *
      1024;

    setIsUploading(true);
    setErrorMessage("");

    const uploadedAttachments:
      ChatAttachment[] =
      [];

    const uploadErrors:
      string[] = [];

    try {
      for (
        const file of
        filesToUpload
      ) {
        if (
          file.size >
          maximumSize
        ) {
          uploadErrors.push(
            `${file.name} exceeds ${CLIENT_MAX_UPLOAD_SIZE_MB} MB.`,
          );

          continue;
        }

        const formData =
          new FormData();

        formData.append(
          "sessionId",
          sessionId,
        );

        formData.append(
          "file",
          file,
        );

        const response =
          await fetch(
            "/api/upload",
            {
              method:
                "POST",
              body:
                formData,
            },
          );

        const result =
          (await response.json()) as UploadApiResponse;

        if (
          !response.ok ||
          !result.success
        ) {
          uploadErrors.push(
            result.success
              ? `${file.name} could not be uploaded.`
              : `${file.name}: ${result.error}`,
          );

          continue;
        }

        let previewUrl:
          | string
          | undefined;

        if (
          result.attachment
            .kind === "image"
        ) {
          previewUrl =
            URL.createObjectURL(
              file,
            );

          previewUrlsReference.current.add(
            previewUrl,
          );
        }

        uploadedAttachments.push(
          {
            ...result.attachment,
            previewUrl,
          },
        );
      }

      if (
        uploadedAttachments.length >
        0
      ) {
        setPendingAttachments(
          (current) =>
            [
              ...current,
              ...uploadedAttachments,
            ].slice(
              0,
              MAX_ATTACHMENTS_PER_MESSAGE,
            ),
        );
      }

      if (
        uploadErrors.length >
        0
      ) {
        setErrorMessage(
          uploadErrors.join(
            " ",
          ),
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The attachment could not be uploaded.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function removePendingAttachment(
    attachmentId: string,
  ) {
    const attachment =
      pendingAttachments.find(
        (item) =>
          item.id ===
          attachmentId,
      );

    if (!attachment) {
      return;
    }

    setPendingAttachments(
      (current) =>
        current.filter(
          (item) =>
            item.id !==
            attachmentId,
        ),
    );

    revokePreview(
      attachment.previewUrl,
    );

    try {
      const response =
        await fetch(
          `/api/upload?uploadId=${encodeURIComponent(
            attachmentId,
          )}&sessionId=${encodeURIComponent(
            sessionId,
          )}`,
          {
            method:
              "DELETE",
          },
        );

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
          ),
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The attachment could not be removed.",
      );
    }
  }

  async function sendMessage() {
    const messageText =
      draft.trim();

    const attachmentSnapshot =
      [
        ...pendingAttachments,
      ];

    if (
      (!messageText &&
        attachmentSnapshot.length ===
          0) ||
      !sessionId ||
      isSending ||
      isUploading
    ) {
      return;
    }

    stopSpeech();

    const temporaryMessageId =
      `temporary-${Date.now()}`;

    const optimisticMessage:
      ChatMessage = {
      id:
        temporaryMessageId,

      conversationId:
        selectedConversationId ||
        "pending",

      role: "user",
      content:
        messageText,

      attachments:
        attachmentSnapshot,

      createdAt:
        new Date().toISOString(),

      status: "sending",
    };

    setMessages(
      (current) => [
        ...current,
        optimisticMessage,
      ],
    );

    setDraft("");
    setIsSending(true);
    setErrorMessage("");
    setNoticeMessage("");

    try {
      const response =
        await fetch(
          "/api/chat",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                sessionId,

                conversationId:
                  selectedConversationId,

                message:
                  messageText,

                attachmentIds:
                  attachmentSnapshot.map(
                    (
                      attachment,
                    ) =>
                      attachment.id,
                  ),
              }),
          },
        );

      const result =
        (await response.json()) as ChatApiResponse;

      if (
        !response.ok ||
        !result.success
      ) {
        throw new Error(
          result.success
            ? "The message could not be sent."
            : result.error,
        );
      }

      attachmentSnapshot.forEach(
        (attachment) => {
          revokePreview(
            attachment.previewUrl,
          );
        },
      );

      setPendingAttachments(
        [],
      );

      setSelectedConversationId(
        result.conversation.id,
      );

      setMessages(
        (current) => [
          ...current.filter(
            (message) =>
              message.id !==
              temporaryMessageId,
          ),

          result.userMessage,
          result.assistantMessage,
        ],
      );

      setConversations(
        (current) => [
          result.conversation,

          ...current.filter(
            (conversation) =>
              conversation.id !==
              result.conversation.id,
          ),
        ],
      );

      if (
        voiceRepliesEnabled
      ) {
        setSpeakingMessageId(
          result.assistantMessage.id,
        );

        try {
          await speechPlayer.play(
            result
              .assistantMessage
              .content,
          );
        } catch (
          voiceError
        ) {
          setSpeakingMessageId(
            null,
          );

          setNoticeMessage(
            voiceError instanceof
            Error
              ? voiceError.message
              : "Nova's voice could not be played.",
          );
        }
      }
    } catch (error) {
      setMessages(
        (current) =>
          current.filter(
            (message) =>
              message.id !==
              temporaryMessageId,
          ),
      );

      setDraft(
        messageText,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The message could not be sent.",
      );
    } finally {
      setIsSending(false);
    }
  }

  function toggleVoiceReplies() {
    const nextValue =
      !voiceRepliesEnabled;

    setVoiceRepliesEnabled(
      nextValue,
    );

    window.localStorage.setItem(
      VOICE_PREFERENCE_KEY,
      String(nextValue),
    );

    if (!nextValue) {
      stopSpeech();
    }

    setNoticeMessage(
      nextValue
        ? "Automatic Nova voice replies are enabled."
        : "Automatic Nova voice replies are disabled.",
    );
  }

  const selectedConversation =
    conversations.find(
      (conversation) =>
        conversation.id ===
        selectedConversationId,
    );

  const speechState =
    speakingMessageId
      ? getMessageSpeechState(
          speakingMessageId,
        )
      : "idle";

  return (
    <div className="relative flex h-dvh min-h-[600px] overflow-hidden bg-slate-950 text-white">
      <div className="site-grid-background pointer-events-none absolute inset-0 opacity-50" />

      <div className="relative hidden h-full w-[320px] shrink-0 lg:block">
        <ConversationSidebar
          conversations={
            conversations
          }
          selectedConversationId={
            selectedConversationId
          }
          isLoading={
            isLoadingConversations
          }
          onSelectConversation={
            loadConversation
          }
          onNewConversation={
            createNewConversation
          }
          onDeleteConversation={
            deleteConversation
          }
        />
      </div>

      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close history sidebar"
            onClick={() =>
              setIsMobileSidebarOpen(
                false,
              )
            }
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <div className="relative h-full w-[min(88vw,340px)] shadow-2xl shadow-black">
            <ConversationSidebar
              conversations={
                conversations
              }
              selectedConversationId={
                selectedConversationId
              }
              isLoading={
                isLoadingConversations
              }
              showCloseButton
              onSelectConversation={
                loadConversation
              }
              onNewConversation={
                createNewConversation
              }
              onDeleteConversation={
                deleteConversation
              }
              onClose={() =>
                setIsMobileSidebarOpen(
                  false,
                )
              }
            />
          </div>
        </div>
      )}

      <main className="relative flex min-w-0 flex-1 flex-col">
        <ChatHeader
          title={
            selectedConversation?.title ||
            "New conversation"
          }
          voiceRepliesEnabled={
            voiceRepliesEnabled
          }
          isSpeechActive={
            speechPlayer.isSpeaking ||
            speechPlayer.isLoading
          }
          onOpenSidebar={() =>
            setIsMobileSidebarOpen(
              true,
            )
          }
          onToggleVoiceReplies={
            toggleVoiceReplies
          }
          onStopSpeech={
            stopSpeech
          }
        />

        {errorMessage && (
          <div className="flex items-start gap-3 border-b border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-100 sm:px-6">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-red-300" />

            <p className="flex-1 leading-6">
              {errorMessage}
            </p>

            <button
              type="button"
              onClick={() =>
                setErrorMessage(
                  "",
                )
              }
              aria-label="Close error"
              className="flex size-6 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {noticeMessage && (
          <div className="flex items-start gap-3 border-b border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm text-violet-100 sm:px-6">
            <Info className="mt-0.5 size-4 shrink-0 text-violet-300" />

            <p className="flex-1 leading-6">
              {noticeMessage}
            </p>

            <button
              type="button"
              onClick={() =>
                setNoticeMessage(
                  "",
                )
              }
              aria-label="Close information"
              className="flex size-6 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {speechPlayer.mode && (
          <div className="flex items-center justify-center gap-2 border-b border-white/5 bg-black/20 px-4 py-1.5 text-[10px] text-slate-500">
            <Volume2 className="size-3" />

            Nova voice:{" "}
            {speechPlayer.mode ===
            "gemini"
              ? "Gemini TTS"
              : "Browser fallback"}
          </div>
        )}

        <ChatMessageList
          messages={messages}
          isTyping={isSending}
          isLoading={
            isLoadingMessages
          }
          speakingMessageId={
            speakingMessageId
          }
          speechState={
            speechState
          }
          onSuggestion={
            setDraft
          }
          onSpeakMessage={(
            message,
          ) => {
            void speakMessage(
              message,
            );
          }}
        />

        <ChatComposer
          sessionId={
            sessionId
          }
          value={draft}
          attachments={
            pendingAttachments
          }
          isSending={
            isSending
          }
          isUploading={
            isUploading
          }
          onChange={setDraft}
          onSend={
            sendMessage
          }
          onFilesSelected={
            uploadFiles
          }
          onRemoveAttachment={(
            attachmentId,
          ) => {
            void removePendingAttachment(
              attachmentId,
            );
          }}
          onVoiceError={
            setErrorMessage
          }
          onVoiceRecordingStart={
            stopSpeech
          }
        />
      </main>
    </div>
  );
}