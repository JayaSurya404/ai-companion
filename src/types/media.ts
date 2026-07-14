export const MAX_ATTACHMENTS_PER_MESSAGE = 3;

export const CLIENT_MAX_UPLOAD_SIZE_MB = 10;

export const MAX_VOICE_RECORDING_SECONDS = 60;

export const ACCEPTED_ATTACHMENT_EXTENSIONS = [
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".pdf",
  ".txt",
  ".md",
  ".json",
  ".csv",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".rtf",
  ".html",
  ".xml",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".py",
  ".java",
  ".c",
  ".cpp",
  ".sql",
].join(",");

export type CameraFacingMode =
  | "user"
  | "environment";

export type CameraStatus =
  | "idle"
  | "requesting"
  | "active"
  | "error"
  | "unsupported";

export interface CameraErrorInfo {
  code:
    | "permission-denied"
    | "not-found"
    | "in-use"
    | "constraint-error"
    | "insecure-context"
    | "unsupported"
    | "unknown";

  message: string;
}

export interface CapturedFrame {
  dataUrl: string;
  width: number;
  height: number;
  capturedAt: string;
}

export type AudioRecorderStatus =
  | "idle"
  | "requesting"
  | "recording"
  | "stopping"
  | "error";

export type SpeechPlaybackMode =
  | "gemini"
  | "browser"
  | null;

export type MessageSpeechState =
  | "idle"
  | "loading"
  | "speaking"
  | "paused";