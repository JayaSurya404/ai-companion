import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { toFile } from "openai";

import { connectToDatabase } from "@/lib/db";
import { getOpenAIClient } from "@/lib/openai";
import {
  validateUploadFile,
} from "@/lib/upload-validation";
import {
  sessionIdSchema,
  uploadIdSchema,
} from "@/lib/validators";
import { Message } from "@/models/Message";
import {
  Upload,
  type OpenAIFilePurpose,
} from "@/models/Upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getSafeUploadError(error: unknown): {
  status: number;
  message: string;
} {
  if (!(error instanceof Error)) {
    return {
      status: 500,
      message:
        "An unexpected upload error occurred.",
    };
  }

  if (error.message.includes("OPENAI_API_KEY")) {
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

  const apiError = error as Error & {
    status?: number;
  };

  if (apiError.status === 401) {
    return {
      status: 401,
      message:
        "OpenAI rejected the API key.",
    };
  }

  if (apiError.status === 413) {
    return {
      status: 413,
      message:
        "The uploaded file is too large.",
    };
  }

  if (apiError.status === 429) {
    return {
      status: 429,
      message:
        "The OpenAI upload limit was reached. Try again shortly.",
    };
  }

  return {
    status: 500,
    message:
      "The file could not be uploaded. Check the server terminal for details.",
  };
}

export async function POST(request: Request) {
  let openAIFileId: string | null = null;

  try {
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error:
            "The uploaded form data is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    const sessionIdValue =
      formData.get("sessionId");

    const fileValue = formData.get("file");

    const sessionValidation =
      sessionIdSchema.safeParse(
        typeof sessionIdValue === "string"
          ? sessionIdValue
          : null,
      );

    if (!sessionValidation.success) {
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

    if (!(fileValue instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          error: "Select a file to upload.",
        },
        {
          status: 400,
        },
      );
    }

    const fileValidation =
      validateUploadFile(fileValue);

    if (!fileValidation.success) {
      return NextResponse.json(
        {
          success: false,
          error: fileValidation.error,
        },
        {
          status: 400,
        },
      );
    }

    await connectToDatabase();

    const {
      safeName,
      extension,
      mimeType,
      kind,
    } = fileValidation.value;

    const fileBuffer = Buffer.from(
      await fileValue.arrayBuffer(),
    );

    const openAI = getOpenAIClient();

    const purpose: OpenAIFilePurpose =
      kind === "image"
        ? "vision"
        : "user_data";

    const openAIFile =
      await openAI.files.create({
        file: await toFile(
          fileBuffer,
          safeName,
          {
            type: mimeType,
          },
        ),

        purpose,
      });

    openAIFileId = openAIFile.id;

    const upload = await Upload.create({
      sessionId: sessionValidation.data,

      originalName: fileValue.name,
      storedName: safeName,
      extension,
      mimeType,
      sizeBytes: fileValue.size,
      kind,

      openAIFileId: openAIFile.id,
      openAIFilePurpose: purpose,

      status: "ready",
      conversationId: null,
      messageId: null,
    });

    return NextResponse.json(
      {
        success: true,

        attachment: {
          id: upload._id.toString(),
          name: upload.originalName,
          mimeType: upload.mimeType,
          sizeBytes: upload.sizeBytes,
          kind: upload.kind,
          createdAt:
            upload.createdAt.toISOString(),
        },
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    if (openAIFileId) {
      try {
        await getOpenAIClient().files.delete(
          openAIFileId,
        );
      } catch (cleanupError) {
        console.error(
          "OpenAI upload cleanup error:",
          cleanupError,
        );
      }
    }

    console.error("Upload API error:", error);

    const safeError =
      getSafeUploadError(error);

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

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);

    const uploadId =
      url.searchParams.get("uploadId");

    const sessionId =
      url.searchParams.get("sessionId");

    const uploadValidation =
      uploadIdSchema.safeParse(uploadId);

    const sessionValidation =
      sessionIdSchema.safeParse(sessionId);

    if (
      !uploadValidation.success ||
      !sessionValidation.success
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "A valid upload ID and session ID are required.",
        },
        {
          status: 400,
        },
      );
    }

    if (
      !mongoose.isValidObjectId(
        uploadValidation.data,
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "The upload ID is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    await connectToDatabase();

    const upload = await Upload.findOne({
      _id: uploadValidation.data,
      sessionId: sessionValidation.data,
      status: "ready",
    });

    if (!upload) {
      return NextResponse.json(
        {
          success: false,
          error: "The upload was not found.",
        },
        {
          status: 404,
        },
      );
    }

    const usedByMessage =
      upload.messageId ||
      (await Message.exists({
        sessionId: sessionValidation.data,
        attachmentIds:
          upload._id.toString(),
      }));

    if (usedByMessage) {
      return NextResponse.json(
        {
          success: false,
          error:
            "An attachment already used in a message cannot be removed separately.",
        },
        {
          status: 409,
        },
      );
    }

    try {
      await getOpenAIClient().files.delete(
        upload.openAIFileId,
      );
    } catch (error) {
      const possibleApiError = error as {
        status?: number;
      };

      if (possibleApiError.status !== 404) {
        throw error;
      }
    }

    await Upload.deleteOne({
      _id: upload._id,
      sessionId: sessionValidation.data,
    });

    return NextResponse.json({
      success: true,
      deletedUploadId:
        upload._id.toString(),
    });
  } catch (error) {
    console.error(
      "Delete upload error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        error:
          "The attachment could not be removed.",
      },
      {
        status: 500,
      },
    );
  }
}