import type { Metadata } from "next";

import { CompanionWorkspace } from "@/components/companion/companion-workspace";

export const metadata: Metadata = {
  title: "Violin 3D Companion",
  description:
    "Talk naturally with Violin using an animated cute 3D anime companion.",
};

export default function CompanionPage() {
  return <CompanionWorkspace />;
}