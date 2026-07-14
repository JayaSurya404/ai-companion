import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/db";
import { getGeminiClient } from "@/lib/gemini";
import { validateUploadFile } from "@/lib/upload-validation";
import {
  sessionIdSchema,
  uploadIdSchema,
} from "@/lib/validators";
import { Message } from "@/models/Message";
import { Upload } from "@/models/Upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FILE_PROCESSING_DELAY_MS = 2_000;
const MAX_FILE_PROCESSING_CHECKS = 15;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function normalizeFileState(
  state: unknown,
): string {
  return String(state || "").toUpperCase();
}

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

  const apiError = error as Error & {
    status?: number;
    code?: number;
  };

  const status =
    apiError.status || apiError.code;

  if (status === 400) {
    return {
      status: 400,
      message:
        "Gemini could not process this file type.",
    };
  }

  if (
    status === 401 ||
    status === 403
  ) {
    return {
      status,
      message:
        "Gemini rejected the API key. Check GEMINI_API_KEY.",
    };
  }

  if (status === 413) {
    return {
      status: 413,
      message:
        "The uploaded file is too large.",
    };
  }

  if (status === 429) {
    return {
      status: 429,
      message:
        "The Gemini free-tier request limit was reached. Try again later.",
    };
  }

  return {
    status: 500,
    message:
      "The file could not be uploaded. Check the server terminal.",
  };
}

export async function POST(
  request: Request,
) {
  let uploadedGeminiFileName:
    | string
    | null = null;

  try {
    let formData: FormData;

    try {
      formData =
        await request.formData();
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

    const fileValue =
      formData.get("file");

    const sessionValidation =
      sessionIdSchema.safeParse(
        typeof sessionIdValue ===
          "string"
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
          error:
            "Select a file to upload.",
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
          error:
            fileValidation.error,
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

    const fileBuffer =
      await fileValue.arrayBuffer();

    const fileBlob = new Blob(
      [fileBuffer],
      {
        type: mimeType,
      },
    );

    const gemini =
      getGeminiClient();

    let geminiFile =
      await gemini.files.upload({
        file: fileBlob,

        config: {
          displayName: safeName,
          mimeType,
        },
      });

    if (!geminiFile.name) {
      throw new Error(
        "Gemini did not return a file name.",
      );
    }

    uploadedGeminiFileName =
      geminiFile.name;

    let processingChecks = 0;

    while (
      normalizeFileState(
        geminiFile.state,
      ) === "PROCESSING" &&
      processingChecks <
        MAX_FILE_PROCESSING_CHECKS
    ) {
      await wait(
        FILE_PROCESSING_DELAY_MS,
      );

      geminiFile =
        await gemini.files.get({
          name:
            uploadedGeminiFileName,
        });

      processingChecks += 1;
    }

    const finalState =
      normalizeFileState(
        geminiFile.state,
      );

    if (finalState === "FAILED") {
      throw new Error(
        "Gemini file processing failed.",
      );
    }

    if (
      finalState === "PROCESSING"
    ) {
      throw new Error(
        "Gemini file processing timed out.",
      );
    }

    if (!geminiFile.uri) {
      throw new Error(
        "Gemini did not return a file URI.",
      );
    }

    const upload =
      await Upload.create({
        sessionId:
          sessionValidation.data,

        originalName:
          fileValue.name,

        storedName: safeName,
        extension,
        mimeType,
        sizeBytes:
          fileValue.size,
        kind,

        provider: "gemini",

        providerFileName:
          uploadedGeminiFileName,

        providerFileUri:
          geminiFile.uri,

        providerFileState:
          finalState || "ACTIVE",

        status: "ready",

        conversationId: null,
        messageId: null,
      });

    return NextResponse.json(
      {
        success: true,

        attachment: {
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
        },
      },
      {
        status: 201,

        headers: {
          "Cache-Control":
            "no-store",
        },
      },
    );
  } catch (error) {
    if (uploadedGeminiFileName) {
      try {
        await getGeminiClient()
          .files.delete({
            name:
              uploadedGeminiFileName,
          });
      } catch (cleanupError) {
        console.error(
          "Gemini file cleanup error:",
          cleanupError,
        );
      }
    }

    console.error(
      "Upload API error:",
      error,
    );

    const safeError =
      getSafeUploadError(error);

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

export async function DELETE(
  request: Request,
) {
  try {
    const url =
      new URL(request.url);

    const uploadId =
      url.searchParams.get(
        "uploadId",
      );

    const sessionId =
      url.searchParams.get(
        "sessionId",
      );

    const uploadValidation =
      uploadIdSchema.safeParse(
        uploadId,
      );

    const sessionValidation =
      sessionIdSchema.safeParse(
        sessionId,
      );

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
          error:
            "The upload ID is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    await connectToDatabase();

    const upload =
      await Upload.findOne({
        _id:
          uploadValidation.data,

        sessionId:
          sessionValidation.data,

        status: "ready",
      });

    if (!upload) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The upload was not found.",
        },
        {
          status: 404,
        },
      );
    }

    const usedByMessage =
      upload.messageId ||
      (await Message.exists({
        sessionId:
          sessionValidation.data,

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
      await getGeminiClient()
        .files.delete({
          name:
            upload.providerFileName,
        });
    } catch (error) {
      const apiError =
        error as {
          status?: number;
          code?: number;
        };

      const status =
        apiError.status ||
        apiError.code;

      if (status !== 404) {
        console.error(
          "Gemini file delete error:",
          error,
        );
      }
    }

    await Upload.deleteOne({
      _id: upload._id,
      sessionId:
        sessionValidation.data,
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