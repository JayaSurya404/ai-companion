export type ChatRole = "user" | "assistant";

export type MessageDeliveryStatus =
  | "sending"
  | "sent"
  | "error";

export type AttachmentKind = "image" | "file";

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: AttachmentKind;
  createdAt: string;

  /**
   * Used only for temporary browser previews.
   * Blob URLs are not stored in MongoDB.
   */
  previewUrl?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: ChatRole;
  content: string;
  attachments: ChatAttachment[];
  createdAt: string;
  status?: MessageDeliveryStatus;
}

export interface ConversationSummary {
  id: string;
  title: string;
  preview: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatSuccessResponse {
  success: true;
  conversation: ConversationSummary;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
}

export interface ConversationHistoryResponse {
  success: true;
  conversations: ConversationSummary[];
}

export interface ConversationMessagesResponse {
  success: true;
  conversation: ConversationSummary;
  messages: ChatMessage[];
}

export interface DeleteConversationResponse {
  success: true;
  deletedConversationId: string;
}

export interface UploadSuccessResponse {
  success: true;
  attachment: ChatAttachment;
}

export interface DeleteUploadSuccessResponse {
  success: true;
  deletedUploadId: string;
}

export interface VisionSuccessResponse {
  success: true;
  answer: string;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
}

export type ChatApiResponse =
  | ChatSuccessResponse
  | ApiErrorResponse;

export type HistoryApiResponse =
  | ConversationHistoryResponse
  | ApiErrorResponse;

export type MessagesApiResponse =
  | ConversationMessagesResponse
  | ApiErrorResponse;

export type UploadApiResponse =
  | UploadSuccessResponse
  | ApiErrorResponse;

export type VisionApiResponse =
  | VisionSuccessResponse
  | ApiErrorResponse;