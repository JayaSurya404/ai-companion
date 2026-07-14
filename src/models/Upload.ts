import {
  type Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";

import type { AttachmentKind } from "@/types/chat";

export type UploadStatus =
  | "ready"
  | "deleted";

export type UploadProvider = "gemini";

export interface IUpload {
  sessionId: string;

  originalName: string;
  storedName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  kind: AttachmentKind;

  provider: UploadProvider;
  providerFileName: string;
  providerFileUri: string;
  providerFileState: string;

  status: UploadStatus;

  conversationId: Types.ObjectId | null;
  messageId: Types.ObjectId | null;

  createdAt: Date;
  updatedAt: Date;
}

const uploadSchema = new Schema<IUpload>(
  {
    sessionId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },

    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },

    storedName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },

    extension: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },

    mimeType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },

    kind: {
      type: String,
      required: true,
      enum: ["image", "file"],
    },

    provider: {
      type: String,
      required: true,
      enum: ["gemini"],
      default: "gemini",
    },

    providerFileName: {
      type: String,
      required: true,
      trim: true,
    },

    providerFileUri: {
      type: String,
      required: true,
      trim: true,
    },

    providerFileState: {
      type: String,
      trim: true,
      default: "ACTIVE",
    },

    status: {
      type: String,
      required: true,
      enum: ["ready", "deleted"],
      default: "ready",
      index: true,
    },

    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
      index: true,
    },

    messageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

uploadSchema.index({
  sessionId: 1,
  createdAt: -1,
});

export const Upload =
  (models.Upload as
    | Model<IUpload>
    | undefined) ??
  model<IUpload>("Upload", uploadSchema);