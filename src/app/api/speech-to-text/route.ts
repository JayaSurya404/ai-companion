// TODO: Implement the speech-to-text API route.
export {};
import { NextResponse } from "next/server";

import { getGeminiAudioModel, getGeminiClient } from "@/lib/gemini";
import { sessionIdSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_SIZE =
  10 * 1024 * 1024;

const ALLOWED_AUDIO_TYPES =
  new Set([
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp3",
    "audio/ogg",
    "audio/aac",
    "audio/flac",
  ]);

function normalizeTranscript(
  transcript: string,
): string {
  return transcript
    .replace(
      /^(transcript|transcription)\s*:\s*/i,
      "",
    )
    .replace(
      /^["']|["']$/g,
      "",
    )
    .trim();
}

function getSpeechError(
  error: unknown,
): {
  status: number;
  message: string;
} {
  if (!(error instanceof Error)) {
    return {
      status: 500,
      message:
        "The recording could not be transcribed.",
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
        "The Gemini free-tier quota was reached. Try again shortly.",
    };
  }

  return {
    status: 500,
    message:
      "The recording could not be transcribed.",
  };
}

export async function POST(
  request: Request,
) {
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
            "The audio request is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    const sessionValue =
      formData.get("sessionId");

    const audioValue =
      formData.get("audio");

    const languageHintValue =
      formData.get(
        "languageHint",
      );

    const sessionValidation =
      sessionIdSchema.safeParse(
        typeof sessionValue ===
          "string"
          ? sessionValue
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

    if (
      !(audioValue instanceof File)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "A microphone recording is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (
      audioValue.size <= 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The microphone recording is empty.",
        },
        {
          status: 400,
        },
      );
    }

    if (
      audioValue.size >
      MAX_AUDIO_SIZE
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The microphone recording exceeds 10 MB.",
        },
        {
          status: 413,
        },
      );
    }

    const mimeType =
      audioValue.type ||
      "audio/wav";

    if (
      !ALLOWED_AUDIO_TYPES.has(
        mimeType,
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The audio format is not supported.",
        },
        {
          status: 400,
        },
      );
    }

    const audioBuffer =
      Buffer.from(
        await audioValue.arrayBuffer(),
      );

    const audioData =
      audioBuffer.toString(
        "base64",
      );

    const languageHint =
      typeof languageHintValue ===
        "string"
        ? languageHintValue.trim()
        : "";

    const gemini =
      getGeminiClient();

    const interaction =
      await gemini.interactions.create({
        model:
          getGeminiAudioModel(),

        input: [
          {
            type: "text",

            text: `
Transcribe the speech in this microphone recording.

Rules:
- Return only the spoken transcript.
- Do not add headings, explanations or quotation marks.
- Preserve the speaker's original language.
- Preserve Tamil, English, Hindi or mixed-language speech naturally.
- Add reasonable punctuation.
${
  languageHint
    ? `- Browser language hint: ${languageHint}.`
    : ""
}
            `.trim(),
          },

          {
            type: "audio",
            data: audioData,
            mime_type: mimeType,
          },
        ],

        generation_config: {
          temperature: 0,
          thinking_level: "minimal",
        },

        store: false,
      });

    const transcript =
      normalizeTranscript(
        String(
          interaction.output_text ||
            "",
        ),
      );

    if (!transcript) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No clear speech was detected. Try speaking closer to the microphone.",
        },
        {
          status: 422,
        },
      );
    }

    return NextResponse.json({
      success: true,
      provider: "gemini",
      transcript,
    });
  } catch (error) {
    console.error(
      "Gemini speech-to-text error:",
      error,
    );

    const safeError =
      getSpeechError(error);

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