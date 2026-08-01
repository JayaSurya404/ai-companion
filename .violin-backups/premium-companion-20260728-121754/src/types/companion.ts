export type CompanionActivity =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export interface CompanionConversationLine {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}
