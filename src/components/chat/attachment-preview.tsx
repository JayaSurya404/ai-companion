import {
  Code2,
  File,
  FileSpreadsheet,
  FileText,
  ImageIcon,
  Presentation,
  X,
} from "lucide-react";

import type {
  ChatAttachment,
} from "@/types/chat";
import { cn } from "@/lib/utils";

interface AttachmentPreviewListProps {
  attachments: ChatAttachment[];

  variant?: "composer" | "message";

  onRemove?: (
    attachmentId: string,
  ) => void;
}

function formatFileSize(
  sizeBytes: number,
): string {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }

  const sizeKilobytes =
    sizeBytes / 1024;

  if (sizeKilobytes < 1024) {
    return `${sizeKilobytes.toFixed(
      sizeKilobytes >= 100 ? 0 : 1,
    )} KB`;
  }

  const sizeMegabytes =
    sizeKilobytes / 1024;

  return `${sizeMegabytes.toFixed(1)} MB`;
}

function getAttachmentIcon(
  attachment: ChatAttachment,
) {
  const lowerName =
    attachment.name.toLowerCase();

  if (attachment.kind === "image") {
    return ImageIcon;
  }

  if (
    lowerName.endsWith(".xls") ||
    lowerName.endsWith(".xlsx") ||
    lowerName.endsWith(".csv")
  ) {
    return FileSpreadsheet;
  }

  if (
    lowerName.endsWith(".ppt") ||
    lowerName.endsWith(".pptx")
  ) {
    return Presentation;
  }

  if (
    lowerName.endsWith(".js") ||
    lowerName.endsWith(".jsx") ||
    lowerName.endsWith(".ts") ||
    lowerName.endsWith(".tsx") ||
    lowerName.endsWith(".py") ||
    lowerName.endsWith(".java") ||
    lowerName.endsWith(".c") ||
    lowerName.endsWith(".cpp") ||
    lowerName.endsWith(".sql")
  ) {
    return Code2;
  }

  if (
    attachment.mimeType.includes(
      "text",
    ) ||
    lowerName.endsWith(".pdf") ||
    lowerName.endsWith(".doc") ||
    lowerName.endsWith(".docx")
  ) {
    return FileText;
  }

  return File;
}

export function AttachmentPreviewList({
  attachments,
  variant = "composer",
  onRemove,
}: AttachmentPreviewListProps) {
  if (attachments.length === 0) {
    return null;
  }

  const isComposer =
    variant === "composer";

  return (
    <div
      className={cn(
        "grid gap-2",

        isComposer
          ? "grid-cols-1 sm:grid-cols-2"
          : "grid-cols-1",
      )}
    >
      {attachments.map((attachment) => {
        const Icon =
          getAttachmentIcon(attachment);

        const showImagePreview =
          attachment.kind === "image" &&
          Boolean(attachment.previewUrl);

        return (
          <div
            key={attachment.id}
            className={cn(
              "relative overflow-hidden rounded-2xl border",

              isComposer
                ? "border-white/10 bg-black/20"
                : "border-white/15 bg-black/15",
            )}
          >
            {showImagePreview ? (
              <div
                role="img"
                aria-label={
                  attachment.name
                }
                className="h-32 w-full bg-cover bg-center sm:h-36"
                style={{
                  backgroundImage: `url("${attachment.previewUrl}")`,
                }}
              />
            ) : (
              <div className="flex items-center gap-3 p-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                  <Icon className="size-5 text-violet-100" />
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    title={attachment.name}
                    className="truncate text-xs font-semibold text-white"
                  >
                    {attachment.name}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-300/75">
                    {formatFileSize(
                      attachment.sizeBytes,
                    )}
                  </p>
                </div>
              </div>
            )}

            {showImagePreview && (
              <div className="flex items-center justify-between gap-2 bg-black/55 px-3 py-2 backdrop-blur-md">
                <p className="truncate text-xs font-medium text-white">
                  {attachment.name}
                </p>

                <span className="shrink-0 text-[10px] text-slate-300">
                  {formatFileSize(
                    attachment.sizeBytes,
                  )}
                </span>
              </div>
            )}

            {onRemove && (
              <button
                type="button"
                onClick={() =>
                  onRemove(attachment.id)
                }
                aria-label={`Remove ${attachment.name}`}
                className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-lg border border-white/15 bg-black/65 text-white backdrop-blur-md transition hover:bg-red-500"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}