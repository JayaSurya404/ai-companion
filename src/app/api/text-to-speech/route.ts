import { NextResponse } from "next/server";
import { z } from "zod";

import {
  getGeminiClient,
  getGeminiTtsModel,
  getGeminiTtsVoice,
} from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(
      1,
      "Text is required.",
    )
    .max(
      Number(
        process.env
          .MAX_TTS_TEXT_LENGTH,
      ) || 4_000,

      "The text is too long for voice playback.",
    ),
});

function createWaveBuffer(
  pcmData: Buffer,
  sampleRate = 24_000,
): Buffer {
  const channelCount = 1;
  const bitsPerSample = 16;

  const bytesPerSample =
    bitsPerSample / 8;

  const byteRate =
    sampleRate *
    channelCount *
    bytesPerSample;

  const blockAlign =
    channelCount *
    bytesPerSample;

  const header =
    Buffer.alloc(44);

  header.write(
    "RIFF",
    0,
    "ascii",
  );

  header.writeUInt32LE(
    36 + pcmData.length,
    4,
  );

  header.write(
    "WAVE",
    8,
    "ascii",
  );

  header.write(
    "fmt ",
    12,
    "ascii",
  );

  header.writeUInt32LE(
    16,
    16,
  );

  header.writeUInt16LE(
    1,
    20,
  );

  header.writeUInt16LE(
    channelCount,
    22,
  );

  header.writeUInt32LE(
    sampleRate,
    24,
  );

  header.writeUInt32LE(
    byteRate,
    28,
  );

  header.writeUInt16LE(
    blockAlign,
    32,
  );

  header.writeUInt16LE(
    bitsPerSample,
    34,
  );

  header.write(
    "data",
    36,
    "ascii",
  );

  header.writeUInt32LE(
    pcmData.length,
    40,
  );

  return Buffer.concat([
    header,
    pcmData,
  ]);
}

function getTtsError(
  error: unknown,
): {
  status: number;
  message: string;
} {
  if (!(error instanceof Error)) {
    return {
      status: 500,
      message:
        "Voice generation failed.",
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
        "Gemini is not configured.",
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
        "The Gemini voice quota was reached.",
    };
  }

  if (status === 404) {
    return {
      status: 404,
      message:
        "The configured Gemini TTS model was not found.",
    };
  }

  return {
    status: 500,
    message:
      "Voice generation failed.",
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
            "The voice request is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    const validation =
      requestSchema.safeParse(
        body,
      );

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,

          error:
            validation.error
              .issues[0]
              ?.message ||
            "The voice request is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    const gemini =
      getGeminiClient();

    const interaction =
      await gemini.interactions.create({
        model:
          getGeminiTtsModel(),

        input: `
Speak as Nova, a warm and friendly AI companion.

Use a natural conversational pace.
Sound supportive, cheerful and clear.
Read the following response exactly without adding extra words:

${validation.data.text}
        `.trim(),

        response_format: {
          type: "audio",
        },

        generation_config: {
          speech_config: [
            {
              voice:
                getGeminiTtsVoice(),
            },
          ],
        },

        store: false,
      });

    const encodedAudio =
      interaction.output_audio
        ?.data;

    if (!encodedAudio) {
      throw new Error(
        "Gemini returned no audio data.",
      );
    }

    const pcmData =
      Buffer.from(
        encodedAudio,
        "base64",
      );

    const waveBuffer =
      createWaveBuffer(
        pcmData,
      );

    return new Response(
      new Uint8Array(
        waveBuffer,
      ),
      {
        status: 200,

        headers: {
          "Content-Type":
            "audio/wav",

          "Content-Length":
            String(
              waveBuffer.length,
            ),

          "Cache-Control":
            "no-store",

          "Content-Disposition":
            'inline; filename="nova-response.wav"',
        },
      },
    );
  } catch (error) {
    console.error(
      "Gemini text-to-speech error:",
      error,
    );

    const safeError =
      getTtsError(error);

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