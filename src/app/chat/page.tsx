import type { Metadata } from "next";

import { ChatLayout } from "@/components/chat/chat-layout";

export const metadata: Metadata = {
  title: "Chat with Nova",
  description:
    "Chat naturally with your personal AI companion.",
};

export default function ChatPage() {
  return <ChatLayout />;
}