import { z } from "zod";

import { MAX_ATTACHMENTS_PER_MESSAGE } from "@/types/media";

export const sessionIdSchema = z
  .string()
  .trim()
  .min(8, "Session ID is too short.")
  .max(100, "Session ID is too long.")
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    "Session ID contains invalid characters.",
  );

export const mongoObjectIdSchema = z
  .string()
  .trim()
  .length(
    24,
    "The ID must contain 24 characters.",
  )
  .regex(
    /^[a-fA-F0-9]{24}$/,
    "The ID is invalid.",
  );

export const conversationIdSchema =
  mongoObjectIdSchema;

export const uploadIdSchema =
  mongoObjectIdSchema;

export const chatRequestSchema = z
  .object({
    sessionId: sessionIdSchema,

    conversationId: conversationIdSchema
      .nullable()
      .optional(),

    message: z
      .string()
      .trim()
      .max(
        6_000,
        "Message cannot contain more than 6,000 characters.",
      )
      .optional()
      .default(""),

    attachmentIds: z
      .array(uploadIdSchema)
      .max(
        MAX_ATTACHMENTS_PER_MESSAGE,
        `A message can contain a maximum of ${MAX_ATTACHMENTS_PER_MESSAGE} attachments.`,
      )
      .optional()
      .default([])
      .refine(
        (attachmentIds) =>
          new Set(attachmentIds).size ===
          attachmentIds.length,
        {
          message:
            "The same attachment cannot be added more than once.",
        },
      ),
  })
  .superRefine((value, context) => {
    if (
      !value.message.trim() &&
      value.attachmentIds.length === 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["message"],
        message:
          "Enter a message or attach a file.",
      });
    }
  });

export const visionRequestSchema = z.object({
  sessionId: sessionIdSchema,

  question: z
    .string()
    .trim()
    .min(1, "Enter a question about the image.")
    .max(
      2_000,
      "The vision question is too long.",
    ),

  imageDataUrl: z
    .string()
    .min(100, "The image data is invalid.")
    .max(
      15_000_000,
      "The captured image is too large.",
    ),
});

export type ChatRequest = z.infer<
  typeof chatRequestSchema
>;

export type VisionRequest = z.infer<
  typeof visionRequestSchema
>;