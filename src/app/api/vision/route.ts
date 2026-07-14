import { NextResponse } from "next/server";

import {
  getGeminiClient,
  getGeminiVisionModel,
} from "@/lib/gemini";
import { COMPANION_SYSTEM_PROMPT } from "@/lib/prompts";
import { visionRequestSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IMAGE_DATA_URL_PATTERN =
  /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\r\n]+)$/;

function calculateBase64Size(
  base64Data: string,
): number {
  const normalizedData =
    base64Data.replace(
      /\s/g,
      "",
    );

  const paddingLength =
    normalizedData.endsWith(
      "==",
    )
      ? 2
      : normalizedData.endsWith(
            "=",
          )
        ? 1
        : 0;

  return (
    Math.floor(
      (normalizedData.length *
        3) /
        4,
    ) - paddingLength
  );
}

function getVisionError(
  error: unknown,
): {
  status: number;
  message: string;
} {
  if (!(error instanceof Error)) {
    return {
      status: 500,

      message:
        "The image could not be analyzed.",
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

  const apiError =
    error as Error & {
      status?: number;
      code?: number;
    };

  const status =
    apiError.status ||
    apiError.code;

  if (
    status === 401 ||
    status === 403
  ) {
    return {
      status,

      message:
        "Gemini rejected the API key.",
    };
  }

  if (status === 429) {
    return {
      status: 429,

      message:
        "The Gemini free-tier quota was reached. Try again later.",
    };
  }

  return {
    status: 500,

    message:
      "The image could not be analyzed.",
  };
}

export async function POST(
  request: Request,
) {
  try {
    let body: unknown;

    try {
      body =
        await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,

          error:
            "The vision request is not valid JSON.",
        },
        {
          status: 400,
        },
      );
    }

    const validationResult =
      visionRequestSchema.safeParse(
        body,
      );

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,

          error:
            validationResult
              .error.issues[0]
              ?.message ||
            "The vision request is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    const {
      question,
      imageDataUrl,
    } = validationResult.data;

    const imageMatch =
      imageDataUrl.match(
        IMAGE_DATA_URL_PATTERN,
      );

    if (!imageMatch) {
      return NextResponse.json(
        {
          success: false,

          error:
            "The image must be a PNG, JPEG or WebP Base64 data URL.",
        },
        {
          status: 400,
        },
      );
    }

    const mimeType =
      imageMatch[1];

    const base64Data =
      imageMatch[2].replace(
        /\s/g,
        "",
      );

    const imageSizeBytes =
      calculateBase64Size(
        base64Data,
      );

    const maximumImageSize =
      10 * 1024 * 1024;

    if (
      imageSizeBytes >
      maximumImageSize
    ) {
      return NextResponse.json(
        {
          success: false,

          error:
            "The captured image exceeds the 10 MB application limit.",
        },
        {
          status: 413,
        },
      );
    }

    const gemini =
      getGeminiClient();

    const interaction =
      await gemini.interactions.create({
        model:
          getGeminiVisionModel(),

        system_instruction: `
${COMPANION_SYSTEM_PROMPT}

You are analyzing a real image or camera frame.
Answer only using details that are actually visible.
Clearly explain when something cannot be determined from the image.
        `.trim(),

        input: [
          {
            type: "text",
            text: question,
          },

          {
            type: "image",

            data:
              base64Data,

            mime_type:
              mimeType,
          },
        ],

        generation_config: {
          temperature: 0.45,
          thinking_level: "low",
        },

        store: false,
      });

    const answer =
      String(
        interaction.output_text ||
          "",
      ).trim();

    if (!answer) {
      throw new Error(
        "Gemini returned an empty vision response.",
      );
    }

    return NextResponse.json({
      success: true,
      provider: "gemini",
      answer,
    });
  } catch (error) {
    console.error(
      "Gemini Vision API error:",
      error,
    );

    const safeError =
      getVisionError(error);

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