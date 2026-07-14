import {
  type Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";

import { MAX_ATTACHMENTS_PER_MESSAGE } from "@/types/media";

export type StoredMessageRole =
  | "user"
  | "assistant";

export interface IMessage {
  conversationId: Types.ObjectId;
  sessionId: string;
  role: StoredMessageRole;
  content: string;
  attachmentIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },

    sessionId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },

    role: {
      type: String,
      required: true,
      enum: ["user", "assistant"],
    },

    content: {
      type: String,
      trim: true,
      maxlength: 12_000,
      default: "",
    },

    attachmentIds: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],

      validate: {
        validator: (
          attachmentIds: string[],
        ) =>
          attachmentIds.length <=
          MAX_ATTACHMENTS_PER_MESSAGE,

        message: `A message can contain a maximum of ${MAX_ATTACHMENTS_PER_MESSAGE} attachments.`,
      },

      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

messageSchema.index({
  conversationId: 1,
  createdAt: 1,
});

export const Message =
  (models.Message as
    | Model<IMessage>
    | undefined) ??
  model<IMessage>(
    "Message",
    messageSchema,
  );