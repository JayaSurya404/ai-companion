import type {
  HydratedDocument,
} from "mongoose";
import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/db";
import {
  getGeminiClient,
  getGeminiFileModel,
  getGeminiTextModel,
  getGeminiVisionModel,
} from "@/lib/gemini";
import { COMPANION_SYSTEM_PROMPT } from "@/lib/prompts";
import { chatRequestSchema } from "@/lib/validators";
import {
  Conversation,
  type IConversation,
} from "@/models/Conversation";
import { Message } from "@/models/Message";
import {
  Upload,
  type IUpload,
} from "@/models/Upload";
import type {
  ChatAttachment,
} from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface UploadLike {
  _id: {
    toString(): string;
  };

  originalName: string;
  mimeType: string;
  sizeBytes: number;
  kind: IUpload["kind"];

  providerFileName: string;
  providerFileUri: string;

  createdAt: Date;

  messageId?: {
    toString(): string;
  } | null;
}

interface PreviousMessageLike {
  role: "user" | "assistant";
  content: string;
  attachmentIds: string[];
}

type GeminiInputItem =
  | {
      type: "text";
      text: string;
    }
  | {
      type: "image";
      uri: string;
      mime_type: string;
    }
  | {
      type: "document";
      uri: string;
      mime_type: string;
    };

interface GeminiReplyResult {
  answer: string;
  interactionId: string;
}

function serializeUpload(
  upload: UploadLike,
): ChatAttachment {
  return {
    id:
      upload._id.toString(),

    name:
      upload.originalName,

    mimeType:
      upload.mimeType,

    sizeBytes:
      upload.sizeBytes,

    kind: upload.kind,

    createdAt:
      upload.createdAt.toISOString(),
  };
}

function createConversationTitle(
  message: string,
  firstAttachmentName?: string,
): string {
  const normalizedMessage =
    message
      .replace(/\s+/g, " ")
      .trim();

  const titleSource =
    normalizedMessage ||
    (firstAttachmentName
      ? `Analyze ${firstAttachmentName}`
      : "New conversation");

  if (titleSource.length <= 48) {
    return titleSource;
  }

  return `${titleSource
    .slice(0, 48)
    .trim()}…`;
}

function createPreview(
  message: string,
): string {
  const normalizedMessage =
    message
      .replace(/\s+/g, " ")
      .trim();

  if (
    normalizedMessage.length <= 140
  ) {
    return normalizedMessage;
  }

  return `${normalizedMessage
    .slice(0, 140)
    .trim()}…`;
}

function createConversationTranscript(
  previousMessages:
    PreviousMessageLike[],
): string {
  if (
    previousMessages.length === 0
  ) {
    return "";
  }

  return previousMessages
    .map((storedMessage) => {
      const speaker =
        storedMessage.role ===
        "assistant"
          ? "Nova"
          : "User";

      return `${speaker}: ${storedMessage.content}`;
    })
    .join("\n\n");
}

function buildPrompt(
  message: string,
  previousMessages:
    PreviousMessageLike[],
  includeTranscript: boolean,
): string {
  const userQuestion =
    message.trim() ||
    "Please analyze the attached content and explain the important details.";

  if (!includeTranscript) {
    return userQuestion;
  }

  const transcript =
    createConversationTranscript(
      previousMessages,
    );

  if (!transcript) {
    return userQuestion;
  }

  return [
    "Continue this conversation naturally.",
    "",
    "Previous conversation:",
    transcript,
    "",
    "Current user message:",
    userQuestion,
  ].join("\n");
}

function buildGeminiInput(
  prompt: string,
  uploads: UploadLike[],
): GeminiInputItem[] {
  const input: GeminiInputItem[] = [
    {
      type: "text",
      text: prompt,
    },
  ];

  for (const upload of uploads) {
    if (!upload.providerFileUri) {
      continue;
    }

    if (upload.kind === "image") {
      input.push({
        type: "image",

        uri:
          upload.providerFileUri,

        mime_type:
          upload.mimeType,
      });

      continue;
    }

    input.push({
      type: "document",

      uri:
        upload.providerFileUri,

      mime_type:
        upload.mimeType,
    });
  }

  return input;
}

function selectGeminiModel(
  uploads: UploadLike[],
): string {
  const containsFile =
    uploads.some(
      (upload) =>
        upload.kind === "file",
    );

  if (containsFile) {
    return getGeminiFileModel();
  }

  const containsImage =
    uploads.some(
      (upload) =>
        upload.kind === "image",
    );

  if (containsImage) {
    return getGeminiVisionModel();
  }

  return getGeminiTextModel();
}

function shouldRetryWithoutProviderState(
  error: unknown,
): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const apiError =
    error as Error & {
      status?: number;
      code?: number;
    };

  const status =
    apiError.status ||
    apiError.code;

  const normalizedMessage =
    error.message.toLowerCase();

  return (
    status === 400 ||
    status === 404 ||
    normalizedMessage.includes(
      "previous_interaction",
    ) ||
    normalizedMessage.includes(
      "interaction not found",
    ) ||
    normalizedMessage.includes(
      "expired",
    )
  );
}

async function requestGeminiReply({
  message,
  previousMessages,
  currentUploads,
  fallbackUploads,
  previousInteractionId,
}: {
  message: string;

  previousMessages:
    PreviousMessageLike[];

  currentUploads: UploadLike[];
  fallbackUploads: UploadLike[];

  previousInteractionId:
    | string
    | null;
}): Promise<GeminiReplyResult> {
  const gemini =
    getGeminiClient();

  const createInteraction =
    async ({
      useProviderState,
      uploads,
    }: {
      useProviderState: boolean;
      uploads: UploadLike[];
    }) => {
      const prompt = buildPrompt(
        message,
        previousMessages,
        !useProviderState,
      );

      const interaction =
        await gemini.interactions.create({
          model:
            selectGeminiModel(
              uploads,
            ),

          system_instruction:
            COMPANION_SYSTEM_PROMPT,

          input:
            buildGeminiInput(
              prompt,
              uploads,
            ),

          generation_config: {
            temperature: 0.85,
            thinking_level: "low",
          },

          store: true,

          ...(useProviderState &&
          previousInteractionId
            ? {
                previous_interaction_id:
                  previousInteractionId,
              }
            : {}),
        });

      const answer =
        String(
          interaction.output_text ||
            "",
        ).trim();

      const interactionId =
        String(
          interaction.id || "",
        ).trim();

      if (!answer) {
        throw new Error(
          "Gemini returned an empty response.",
        );
      }

      if (!interactionId) {
        throw new Error(
          "Gemini did not return an interaction ID.",
        );
      }

      return {
        answer,
        interactionId,
      };
    };

  if (
    previousInteractionId
  ) {
    try {
      return await createInteraction({
        useProviderState: true,
        uploads: currentUploads,
      });
    } catch (error) {
      if (
        !shouldRetryWithoutProviderState(
          error,
        )
      ) {
        throw error;
      }

      console.warn(
        "Gemini conversation state expired. Rebuilding from MongoDB history.",
      );
    }
  }

  return createInteraction({
    useProviderState: false,

    uploads:
      fallbackUploads.slice(-6),
  });
}

function getSafeErrorResponse(
  error: unknown,
): {
  status: number;
  message: string;
} {
  if (!(error instanceof Error)) {
    return {
      status: 500,

      message:
        "An unexpected server error occurred.",
    };
  }

  if (
    error.message.includes(
      "GEMINI_API_KEY",
    )
  ) {
    return {
      status: 503,

      message:
        "Gemini is not configured. Add GEMINI_API_KEY to .env.local.",
    };
  }

  if (
    error.message.includes(
      "MONGODB_URI",
    )
  ) {
    return {
      status: 503,

      message:
        "MongoDB is not configured. Add MONGODB_URI to .env.local.",
    };
  }

  const apiError =
    error as Error & {
      status?: number;
      code?: number;
    };

  const status =
    apiError.status ||
    apiError.code;

  if (status === 400) {
    return {
      status: 400,

      message:
        "Gemini could not process the submitted message or attachment.",
    };
  }

  if (
    status === 401 ||
    status === 403
  ) {
    return {
      status,

      message:
        "Gemini rejected the API key. Check GEMINI_API_KEY in .env.local.",
    };
  }

  if (status === 404) {
    return {
      status: 404,

      message:
        "The configured Gemini model could not be found. Check the model name.",
    };
  }

  if (status === 429) {
    return {
      status: 429,

      message:
        "The Gemini free-tier quota was reached. Wait briefly and try again.",
    };
  }

  if (
    typeof status === "number" &&
    status >= 500
  ) {
    return {
      status: 502,

      message:
        "Gemini is temporarily unavailable. Try again shortly.",
    };
  }

  return {
    status: 500,

    message:
      "The message could not be processed. Check the server terminal.",
  };
}

export async function POST(
  request: Request,
) {
  try {
    let requestBody: unknown;

    try {
      requestBody =
        await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,

          error:
            "The request body is not valid JSON.",
        },
        {
          status: 400,
        },
      );
    }

    const validationResult =
      chatRequestSchema.safeParse(
        requestBody,
      );

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,

          error:
            validationResult
              .error.issues[0]
              ?.message ||
            "The submitted message is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    const {
      sessionId,
      conversationId,
      message,
      attachmentIds,
    } = validationResult.data;

    await connectToDatabase();

    let conversation:
      | HydratedDocument<IConversation>
      | null = null;

    if (conversationId) {
      conversation =
        await Conversation.findOne({
          _id: conversationId,
          sessionId,
        });

      if (!conversation) {
        return NextResponse.json(
          {
            success: false,

            error:
              "The selected conversation was not found.",
          },
          {
            status: 404,
          },
        );
      }
    }

    const previousMessages =
      conversation
        ? await Message.find({
            conversationId:
              conversation._id,

            sessionId,
          })
            .sort({
              createdAt: -1,
              _id: -1,
            })
            .limit(16)
            .lean()
        : [];

    previousMessages.reverse();

    const previousAttachmentIds =
      previousMessages.flatMap(
        (storedMessage) =>
          storedMessage.attachmentIds ||
          [],
      );

    const allAttachmentIds = [
      ...new Set([
        ...previousAttachmentIds,
        ...attachmentIds,
      ]),
    ];

    const allUploads =
      allAttachmentIds.length > 0
        ? await Upload.find({
            _id: {
              $in:
                allAttachmentIds,
            },

            sessionId,
            status: "ready",
          }).lean()
        : [];

    const uploadMap =
      new Map<
        string,
        UploadLike
      >(
        allUploads.map(
          (upload) => [
            upload._id.toString(),
            upload,
          ],
        ),
      );

    const currentUploads =
      attachmentIds
        .map((attachmentId) =>
          uploadMap.get(
            attachmentId,
          ),
        )
        .filter(
          (
            upload,
          ): upload is UploadLike =>
            Boolean(upload),
        );

    if (
      currentUploads.length !==
      attachmentIds.length
    ) {
      return NextResponse.json(
        {
          success: false,

          error:
            "One or more attachments could not be found.",
        },
        {
          status: 400,
        },
      );
    }

    const unavailableAttachment =
      currentUploads.find(
        (upload) =>
          Boolean(upload.messageId),
      );

    if (
      unavailableAttachment
    ) {
      return NextResponse.json(
        {
          success: false,

          error:
            "One of the attachments has already been used.",
        },
        {
          status: 409,
        },
      );
    }

    const previousMessageInput:
      PreviousMessageLike[] =
      previousMessages.map(
        (storedMessage) => ({
          role:
            storedMessage.role,

          content:
            storedMessage.content,

          attachmentIds:
            storedMessage
              .attachmentIds ||
            [],
        }),
      );

    const geminiResult =
      await requestGeminiReply({
        message,

        previousMessages:
          previousMessageInput,

        currentUploads,

        fallbackUploads:
          allUploads,

        previousInteractionId:
          conversation
            ?.providerConversationId ||
          null,
      });

    if (!conversation) {
      conversation =
        await Conversation.create({
          sessionId,

          title:
            createConversationTitle(
              message,
              currentUploads[0]
                ?.originalName,
            ),

          lastMessage: "",
          messageCount: 0,

          aiProvider:
            "gemini",

          providerConversationId:
            geminiResult.interactionId,
        });
    } else {
      conversation.aiProvider =
        "gemini";

      conversation.providerConversationId =
        geminiResult.interactionId;
    }

    const createdMessages =
      await Message.create([
        {
          conversationId:
            conversation._id,

          sessionId,
          role: "user",
          content: message,

          attachmentIds,
        },

        {
          conversationId:
            conversation._id,

          sessionId,
          role: "assistant",

          content:
            geminiResult.answer,

          attachmentIds: [],
        },
      ]);

    const userMessage =
      createdMessages[0];

    const assistantMessage =
      createdMessages[1];

    if (
      attachmentIds.length > 0
    ) {
      await Upload.updateMany(
        {
          _id: {
            $in: attachmentIds,
          },

          sessionId,
          messageId: null,
        },

        {
          $set: {
            conversationId:
              conversation._id,

            messageId:
              userMessage._id,
          },
        },
      );
    }

    conversation.lastMessage =
      createPreview(
        geminiResult.answer,
      );

    conversation.messageCount += 2;

    await conversation.save();

    return NextResponse.json(
      {
        success: true,

        provider: "gemini",

        conversation: {
          id:
            conversation._id.toString(),

          title:
            conversation.title,

          preview:
            conversation.lastMessage,

          messageCount:
            conversation.messageCount,

          createdAt:
            conversation.createdAt.toISOString(),

          updatedAt:
            conversation.updatedAt.toISOString(),
        },

        userMessage: {
          id:
            userMessage._id.toString(),

          conversationId:
            conversation._id.toString(),

          role:
            userMessage.role,

          content:
            userMessage.content,

          attachments:
            currentUploads.map(
              serializeUpload,
            ),

          createdAt:
            userMessage.createdAt.toISOString(),

          status: "sent",
        },

        assistantMessage: {
          id:
            assistantMessage._id.toString(),

          conversationId:
            conversation._id.toString(),

          role:
            assistantMessage.role,

          content:
            assistantMessage.content,

          attachments: [],

          createdAt:
            assistantMessage.createdAt.toISOString(),

          status: "sent",
        },
      },
      {
        headers: {
          "Cache-Control":
            "no-store",
        },
      },
    );
  } catch (error) {
    console.error(
      "Gemini Chat API error:",
      error,
    );

    const safeError =
      getSafeErrorResponse(error);

    return NextResponse.json(
      {
        success: false,

        error:
          safeError.message,
      },
      {
        status:
          safeError.status,
      },
    );
  }
}