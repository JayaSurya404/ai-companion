import OpenAI from "openai";

let openAIClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is missing. Add it to .env.local.",
    );
  }

  if (!openAIClient) {
    openAIClient = new OpenAI({
      apiKey,
      timeout: 90_000,
      maxRetries: 2,
    });
  }

  return openAIClient;
}

export function getOpenAITextModel(): string {
  return (
    process.env.OPENAI_TEXT_MODEL?.trim() ||
    "gpt-5.6"
  );
}

export function getOpenAIVisionModel(): string {
  return (
    process.env.OPENAI_VISION_MODEL?.trim() ||
    getOpenAITextModel()
  );
}