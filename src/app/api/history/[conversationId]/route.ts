import mongoose from "mongoose";
import type {
  NextRequest,
} from "next/server";
import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/db";
import { getGeminiClient } from "@/lib/gemini";
import { sessionIdSchema } from "@/lib/validators";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { Upload } from "@/models/Upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{
    conversationId: string;
  }>;
}

async function validateRequest(
  request: NextRequest,
  context: RouteContext,
) {
  const {
    conversationId,
  } = await context.params;

  const sessionId =
    request.nextUrl
      .searchParams.get(
        "sessionId",
      );

  const sessionValidation =
    sessionIdSchema.safeParse(
      sessionId,
    );

  if (!sessionValidation.success) {
    return {
      valid: false as const,

      response:
        NextResponse.json(
          {
            success: false,

            error:
              "A valid browser session ID is required.",
          },
          {
            status: 400,
          },
        ),
    };
  }

  if (
    !mongoose.isValidObjectId(
      conversationId,
    )
  ) {
    return {
      valid: false as const,

      response:
        NextResponse.json(
          {
            success: false,

            error:
              "The conversation ID is invalid.",
          },
          {
            status: 400,
          },
        ),
    };
  }

  return {
    valid: true as const,
    conversationId,
    sessionId:
      sessionValidation.data,
  };
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    const validation =
      await validateRequest(
        request,
        context,
      );

    if (!validation.valid) {
      return validation.response;
    }

    await connectToDatabase();

    const conversation =
      await Conversation.findOne({
        _id:
          validation.conversationId,

        sessionId:
          validation.sessionId,
      }).lean();

    if (!conversation) {
      return NextResponse.json(
        {
          success: false,

          error:
            "The conversation was not found.",
        },
        {
          status: 404,
        },
      );
    }

    const messages =
      await Message.find({
        conversationId:
          validation.conversationId,

        sessionId:
          validation.sessionId,
      })
        .sort({
          createdAt: 1,
          _id: 1,
        })
        .lean();

    const attachmentIds = [
      ...new Set(
        messages.flatMap(
          (message) =>
            message.attachmentIds ||
            [],
        ),
      ),
    ];

    const uploads =
      attachmentIds.length > 0
        ? await Upload.find({
            _id: {
              $in:
                attachmentIds,
            },

            sessionId:
              validation.sessionId,

            status: "ready",
          }).lean()
        : [];

    const uploadMap =
      new Map(
        uploads.map(
          (upload) => [
            upload._id.toString(),
            upload,
          ],
        ),
      );

    return NextResponse.json(
      {
        success: true,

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

        messages:
          messages.map(
            (message) => ({
              id:
                message._id.toString(),

              conversationId:
                message.conversationId.toString(),

              role:
                message.role,

              content:
                message.content,

              attachments: (
                message
                  .attachmentIds ||
                []
              )
                .map(
                  (
                    attachmentId,
                  ) =>
                    uploadMap.get(
                      attachmentId,
                    ),
                )
                .filter(
                  (
                    upload,
                  ) =>
                    Boolean(upload),
                )
                .map(
                  (upload) => ({
                    id:
                      upload!._id.toString(),

                    name:
                      upload!.originalName,

                    mimeType:
                      upload!.mimeType,

                    sizeBytes:
                      upload!.sizeBytes,

                    kind:
                      upload!.kind,

                    createdAt:
                      upload!.createdAt.toISOString(),
                  }),
                ),

              createdAt:
                message.createdAt.toISOString(),

              status: "sent",
            }),
          ),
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
      "Load conversation error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,

        error:
          "The conversation could not be loaded.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    const validation =
      await validateRequest(
        request,
        context,
      );

    if (!validation.valid) {
      return validation.response;
    }

    await connectToDatabase();

    const conversation =
      await Conversation.findOne({
        _id:
          validation.conversationId,

        sessionId:
          validation.sessionId,
      });

    if (!conversation) {
      return NextResponse.json(
        {
          success: false,

          error:
            "The conversation was not found.",
        },
        {
          status: 404,
        },
      );
    }

    const uploads =
      await Upload.find({
        conversationId:
          validation.conversationId,

        sessionId:
          validation.sessionId,
      }).lean();

    if (uploads.length > 0) {
      try {
        const gemini =
          getGeminiClient();

        const deletionResults =
          await Promise.allSettled(
            uploads
              .filter(
                (upload) =>
                  Boolean(
                    upload.providerFileName,
                  ),
              )
              .map((upload) =>
                gemini.files.delete({
                  name:
                    upload.providerFileName,
                }),
              ),
          );

        deletionResults.forEach(
          (result) => {
            if (
              result.status ===
              "rejected"
            ) {
              console.error(
                "Gemini file cleanup failed:",
                result.reason,
              );
            }
          },
        );
      } catch (error) {
        console.error(
          "Gemini conversation cleanup error:",
          error,
        );
      }
    }

    await Promise.all([
      Message.deleteMany({
        conversationId:
          validation.conversationId,

        sessionId:
          validation.sessionId,
      }),

      Upload.deleteMany({
        conversationId:
          validation.conversationId,

        sessionId:
          validation.sessionId,
      }),

      Conversation.deleteOne({
        _id:
          validation.conversationId,

        sessionId:
          validation.sessionId,
      }),
    ]);

    return NextResponse.json({
      success: true,

      deletedConversationId:
        validation.conversationId,
    });
  } catch (error) {
    console.error(
      "Delete conversation error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,

        error:
          "The conversation could not be deleted.",
      },
      {
        status: 500,
      },
    );
  }
}