import { GoogleGenAI } from "@google/genai";

let geminiClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is missing. Add it to .env.local.",
    );
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
    });
  }

  return geminiClient;
}

export function getGeminiTextModel(): string {
  return (
    process.env.GEMINI_TEXT_MODEL?.trim() ||
    "gemini-3.5-flash"
  );
}

export function getGeminiVisionModel(): string {
  return (
    process.env.GEMINI_VISION_MODEL?.trim() ||
    getGeminiTextModel()
  );
}

export function getGeminiFileModel(): string {
  return (
    process.env.GEMINI_FILE_MODEL?.trim() ||
    getGeminiTextModel()
  );
}

export function getGeminiAudioModel(): string {
  return (
    process.env.GEMINI_AUDIO_MODEL?.trim() ||
    getGeminiTextModel()
  );
}

export function getGeminiLiveModel(): string {
  return (
    process.env.GEMINI_LIVE_MODEL?.trim() ||
    "gemini-3.1-flash-live-preview"
  );
}

export function getGeminiTtsModel(): string {
  return (
    process.env.GEMINI_TTS_MODEL?.trim() ||
    "gemini-3.1-flash-tts-preview"
  );
}

export function getGeminiTtsVoice(): string {
  return (
    process.env.GEMINI_TTS_VOICE?.trim() ||
    "Kore"
  );
}