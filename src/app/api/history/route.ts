import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/db";
import { sessionIdSchema } from "@/lib/validators";
import { Conversation } from "@/models/Conversation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
) {
  try {
    const sessionId =
      request.nextUrl.searchParams.get(
        "sessionId",
      );

    const validationResult =
      sessionIdSchema.safeParse(sessionId);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error:
            "A valid browser session ID is required.",
        },
        {
          status: 400,
        },
      );
    }

    await connectToDatabase();

    const conversations =
      await Conversation.find({
        sessionId: validationResult.data,
      })
        .sort({
          updatedAt: -1,
        })
        .limit(50)
        .lean();

    return NextResponse.json(
      {
        success: true,

        conversations:
          conversations.map(
            (conversation) => ({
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
            }),
          ),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error(
      "Conversation history error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        error:
          "Conversation history could not be loaded.",
      },
      {
        status: 500,
      },
    );
  }
}