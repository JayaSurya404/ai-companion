import type { Metadata } from "next";

import { CompanionWorkspace } from "@/components/companion/companion-workspace";

export const metadata: Metadata = {
  title: "Violin AI Companion",
  description:
    "Talk naturally with Violin using voice, text, files and an animated premium VRM anime companion.",
};

export default function CompanionPage() {
  return <CompanionWorkspace />;
}
