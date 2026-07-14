import type {
  Metadata,
} from "next";

import { CameraWorkspace } from "@/components/camera/camera-workspace";

export const metadata: Metadata = {
  title: "Live Camera AI",

  description:
    "Show real-world objects to Nova and ask questions using Gemini vision.",
};

export default function CameraPage() {
  return <CameraWorkspace />;
}