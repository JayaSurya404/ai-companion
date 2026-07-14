import type { AttachmentKind } from "@/types/chat";

const IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const EXTENSION_MIME_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",

  pdf: "application/pdf",

  txt: "text/plain",
  md: "text/markdown",
  json: "application/json",
  csv: "text/csv",
  html: "text/html",
  xml: "text/xml",

  doc: "application/msword",
  docx:
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

  ppt: "application/vnd.ms-powerpoint",
  pptx:
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",

  xls: "application/vnd.ms-excel",
  xlsx:
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

  rtf: "application/rtf",

  js: "text/javascript",
  jsx: "text/jsx",
  ts: "text/x-typescript",
  tsx: "text/tsx",
  py: "text/x-python",
  java: "text/x-java",
  c: "text/x-c",
  cpp: "text/x-c++",
  sql: "application/x-sql",
};

export interface ValidatedUpload {
  safeName: string;
  extension: string;
  mimeType: string;
  kind: AttachmentKind;
  maxSizeBytes: number;
}

export type UploadValidationResult =
  | {
      success: true;
      value: ValidatedUpload;
    }
  | {
      success: false;
      error: string;
    };

export function getConfiguredMaxUploadSizeMb(): number {
  const configuredValue = Number(
    process.env.MAX_UPLOAD_SIZE_MB,
  );

  if (
    !Number.isFinite(configuredValue) ||
    configuredValue < 1
  ) {
    return 10;
  }

  return Math.min(configuredValue, 25);
}

export function getFileExtension(
  filename: string,
): string {
  const finalDotIndex = filename.lastIndexOf(".");

  if (
    finalDotIndex <= 0 ||
    finalDotIndex === filename.length - 1
  ) {
    return "";
  }

  return filename
    .slice(finalDotIndex + 1)
    .toLowerCase();
}

export function sanitizeFilename(
  filename: string,
): string {
  const cleanedFilename = filename
    .normalize("NFKD")
    .replace(/[^\w.\- ]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 120);

  return cleanedFilename || `upload-${Date.now()}`;
}

export function validateUploadFile(
  file: File,
): UploadValidationResult {
  const extension = getFileExtension(file.name);

  const fallbackMimeType =
    EXTENSION_MIME_TYPES[extension];

  if (!extension || !fallbackMimeType) {
    return {
      success: false,
      error:
        "This file type is not supported. Upload an image, PDF, Word, text, code, spreadsheet or presentation file.",
    };
  }

  const maxSizeMb =
    getConfiguredMaxUploadSizeMb();

  const maxSizeBytes =
    maxSizeMb * 1024 * 1024;

  if (file.size <= 0) {
    return {
      success: false,
      error: "The selected file is empty.",
    };
  }

  if (file.size > maxSizeBytes) {
    return {
      success: false,
      error: `The file is too large. Maximum allowed size is ${maxSizeMb} MB.`,
    };
  }

  const browserMimeType =
    file.type.trim().toLowerCase();

  const mimeType =
    browserMimeType &&
    browserMimeType !==
      "application/octet-stream"
      ? browserMimeType
      : fallbackMimeType;

  const kind: AttachmentKind =
    IMAGE_MIME_TYPES.has(fallbackMimeType)
      ? "image"
      : "file";

  return {
    success: true,

    value: {
      safeName: sanitizeFilename(file.name),
      extension,
      mimeType:
        kind === "image"
          ? fallbackMimeType
          : mimeType,
      kind,
      maxSizeBytes,
    },
  };
}