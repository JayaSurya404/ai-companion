import OpenAI from "openai";
import type { HydratedDocument } from "mongoose";
import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/db";
import {
  getOpenAIClient,
  getOpenAITextModel,
  getOpenAIVisionModel,
} from "@/lib/openai";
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
  openAIFileId: string;
  createdAt: Date;
}

function serializeUpload(
  upload: UploadLike,
): ChatAttachment {
  return {
    id: upload._id.toString(),
    name: upload.originalName,
    mimeType: upload.mimeType,
    sizeBytes: upload.sizeBytes,
    kind: upload.kind,
    createdAt:
      upload.createdAt.toISOString(),
  };
}

function createConversationTitle(
  message: string,
  firstAttachmentName?: string,
): string {
  const normalizedMessage = message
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

function createPreview(message: string): string {
  const normalizedMessage = message
    .replace(/\s+/g, " ")
    .trim();

  if (normalizedMessage.length <= 140) {
    return normalizedMessage;
  }

  return `${normalizedMessage
    .slice(0, 140)
    .trim()}…`;
}

function buildUserContent(
  message: string,
  uploads: UploadLike[],
): OpenAI.Responses.ResponseInputContent[] {
  const content:
    OpenAI.Responses.ResponseInputContent[] =
    [];

  content.push({
    type: "input_text",

    text:
      message.trim() ||
      "Please analyze the attached content and explain the important details.",
  });

  for (const upload of uploads) {
    if (upload.kind === "image") {
      content.push({
        type: "input_image",
        file_id: upload.openAIFileId,
        detail: "auto",
      });

      continue;
    }

    content.push({
      type: "input_file",
      file_id: upload.openAIFileId,
    });
  }

  return content;
}

function getSafeErrorResponse(error: unknown): {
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
    error.message.includes("OPENAI_API_KEY")
  ) {
    return {
      status: 503,
      message:
        "OpenAI is not configured. Add OPENAI_API_KEY to .env.local.",
    };
  }

  if (error.message.includes("MONGODB_URI")) {
    return {
      status: 503,
      message:
        "MongoDB is not configured. Add MONGODB_URI to .env.local.",
    };
  }

  const possibleApiError = error as Error & {
    status?: number;
  };

  if (possibleApiError.status === 400) {
    return {
      status: 400,
      message:
        "OpenAI could not process one of the supplied files. Confirm that the file is valid and supported.",
    };
  }

  if (possibleApiError.status === 401) {
    return {
      status: 401,
      message:
        "OpenAI rejected the API key. Check OPENAI_API_KEY in .env.local.",
    };
  }

  if (possibleApiError.status === 403) {
    return {
      status: 403,
      message:
        "This OpenAI project does not have access to the selected model.",
    };
  }

  if (possibleApiError.status === 429) {
    return {
      status: 429,
      message:
        "The OpenAI rate or usage limit was reached. Check your API billing and limits.",
    };
  }

  if (
    typeof possibleApiError.status === "number" &&
    possibleApiError.status >= 500
  ) {
    return {
      status: 502,
      message:
        "The AI service is temporarily unavailable. Try again.",
    };
  }

  return {
    status: 500,
    message:
      "The message could not be processed. Check the server terminal for details.",
  };
}

export async function POST(request: Request) {
  try {
    let requestBody: unknown;

    try {
      requestBody = await request.json();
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
            validationResult.error.issues[0]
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

    const previousMessages = conversation
      ? await Message.find({
          conversationId: conversation._id,
          sessionId,
        })
          .sort({
            createdAt: -1,
            _id: -1,
          })
          .limit(14)
          .lean()
      : [];

    previousMessages.reverse();

    const previousAttachmentIds =
      previousMessages.flatMap(
        (storedMessage) =>
          storedMessage.attachmentIds || [],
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
              $in: allAttachmentIds,
            },

            sessionId,
            status: "ready",
          }).lean()
        : [];

    const uploadMap = new Map(
      allUploads.map((upload) => [
        upload._id.toString(),
        upload,
      ]),
    );

    const currentUploads =
      attachmentIds
        .map((attachmentId) =>
          uploadMap.get(attachmentId),
        )
        .filter(
          (
            upload,
          ): upload is NonNullable<
            typeof upload
          > => Boolean(upload),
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
          upload.messageId !== null &&
          upload.messageId !== undefined,
      );

    if (unavailableAttachment) {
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

    const modelInput:
      OpenAI.Responses.ResponseInput =
      previousMessages.map(
        (storedMessage) => {
          if (
            storedMessage.role ===
            "assistant"
          ) {
            return {
              role: "assistant",
              content:
                storedMessage.content,
            };
          }

          const storedUploads =
            (
              storedMessage.attachmentIds ||
              []
            )
              .map((attachmentId) =>
                uploadMap.get(
                  attachmentId,
                ),
              )
              .filter(
                (
                  upload,
                ): upload is NonNullable<
                  typeof upload
                > => Boolean(upload),
              );

          return {
            role: "user",

            content: buildUserContent(
              storedMessage.content,
              storedUploads,
            ),
          };
        },
      );

    modelInput.push({
      role: "user",

      content: buildUserContent(
        message,
        currentUploads,
      ),
    });

    const openAI = getOpenAIClient();

    const selectedModel =
      currentUploads.length > 0
        ? getOpenAIVisionModel()
        : getOpenAITextModel();

    const aiResponse =
      await openAI.responses.create({
        model: selectedModel,

        instructions:
          COMPANION_SYSTEM_PROMPT,

        input: modelInput,

        max_output_tokens: 1_000,

        store: false,
      });

    const assistantReply =
      aiResponse.output_text.trim();

    if (!assistantReply) {
      throw new Error(
        "OpenAI returned an empty response.",
      );
    }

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
        });
    }

    const createdMessages =
      await Message.create([
        {
          conversationId:
            conversation._id,

          sessionId,
          role: "user",
          content: message,

          attachmentIds:
            attachmentIds,
        },

        {
          conversationId:
            conversation._id,

          sessionId,
          role: "assistant",
          content: assistantReply,
          attachmentIds: [],
        },
      ]);

    const userMessage =
      createdMessages[0];

    const assistantMessage =
      createdMessages[1];

    if (attachmentIds.length > 0) {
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
      createPreview(assistantReply);

    conversation.messageCount += 2;

    await conversation.save();

    return NextResponse.json(
      {
        success: true,

        conversation: {
          id: conversation._id.toString(),
          title: conversation.title,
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
          id: userMessage._id.toString(),

          conversationId:
            conversation._id.toString(),

          role: userMessage.role,
          content: userMessage.content,

          attachments:
            currentUploads.map(
              serializeUpload,
            ),

          createdAt:
            userMessage.createdAt.toISOString(),

          status: "sent",
        },

        assistantMessage: {
          id: assistantMessage._id.toString(),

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
        status: 200,

        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Chat API error:", error);

    const safeError =
      getSafeErrorResponse(error);

    return NextResponse.json(
      {
        success: false,
        error: safeError.message,
      },
      {
        status: safeError.status,
      },
    );
  }
}