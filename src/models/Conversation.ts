import {
  type Model,
  Schema,
  model,
  models,
} from "mongoose";

export type AiProvider = "gemini";

export interface IConversation {
  sessionId: string;

  title: string;
  lastMessage: string;
  messageCount: number;

  aiProvider: AiProvider;
  providerConversationId: string;

  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema =
  new Schema<IConversation>(
    {
      sessionId: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
        index: true,
      },

      title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
        default: "New conversation",
      },

      lastMessage: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
      },

      messageCount: {
        type: Number,
        min: 0,
        default: 0,
      },

      aiProvider: {
        type: String,
        enum: ["gemini"],
        default: "gemini",
      },

      providerConversationId: {
        type: String,
        trim: true,
        default: "",
      },
    },
    {
      timestamps: true,
      versionKey: false,
    },
  );

conversationSchema.index({
  sessionId: 1,
  updatedAt: -1,
});

export const Conversation =
  (models.Conversation as
    | Model<IConversation>
    | undefined) ??
  model<IConversation>(
    "Conversation",
    conversationSchema,
  );