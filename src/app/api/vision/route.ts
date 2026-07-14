import OpenAI from "openai";
import { NextResponse } from "next/server";

import {
  getOpenAIClient,
  getOpenAIVisionModel,
} from "@/lib/openai";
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
    base64Data.replace(/\s/g, "");

  const paddingLength =
    normalizedData.endsWith("==")
      ? 2
      : normalizedData.endsWith("=")
        ? 1
        : 0;

  return (
    Math.floor(
      (normalizedData.length * 3) / 4,
    ) - paddingLength
  );
}

export async function POST(request: Request) {
  try {
    let body: unknown;

    try {
      body = await request.json();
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
      visionRequestSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error:
            validationResult.error.issues[0]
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

    const base64Data = imageMatch[2];

    const imageSizeBytes =
      calculateBase64Size(base64Data);

    const maximumImageSize =
      10 * 1024 * 1024;

    if (imageSizeBytes > maximumImageSize) {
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

    const openAI = getOpenAIClient();

    const input:
      OpenAI.Responses.ResponseInput = [
      {
        role: "user",

        content: [
          {
            type: "input_text",
            text: question,
          },

          {
            type: "input_image",
            image_url: imageDataUrl,
            detail: "auto",
          },
        ],
      },
    ];

    const response =
      await openAI.responses.create({
        model: getOpenAIVisionModel(),

        instructions: `
${COMPANION_SYSTEM_PROMPT}

You are currently analyzing a real image or camera frame.
Answer only using details that are actually visible in the supplied image.
Clearly say when something cannot be determined from the image.
        `.trim(),

        input,
        max_output_tokens: 800,
        store: false,
      });

    const answer =
      response.output_text.trim();

    if (!answer) {
      throw new Error(
        "OpenAI returned an empty vision response.",
      );
    }

    return NextResponse.json({
      success: true,
      answer,
    });
  } catch (error) {
    console.error("Vision API error:", error);

    const apiError = error as Error & {
      status?: number;
    };

    if (apiError.status === 401) {
      return NextResponse.json(
        {
          success: false,
          error:
            "OpenAI rejected the API key.",
        },
        {
          status: 401,
        },
      );
    }

    if (apiError.status === 429) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The OpenAI usage or rate limit was reached.",
        },
        {
          status: 429,
        },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error:
          "The image could not be analyzed.",
      },
      {
        status: 500,
      },
    );
  }
}