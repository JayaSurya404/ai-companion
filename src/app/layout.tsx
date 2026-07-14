import type {
  CSSProperties,
  ReactNode,
} from "react";
import type {
  Metadata,
  Viewport,
} from "next";

import "./globals.css";

const fontVariables = {
  "--font-body":
    '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',

  "--font-display":
    '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
} as CSSProperties &
  Record<`--${string}`, string>;

export const metadata: Metadata = {
  title: {
    default: "AI Companion",
    template: "%s | AI Companion",
  },

  description:
    "A multimodal AI companion with chat, voice, camera, files and an interactive 3D character.",

  applicationName:
    "AI Companion",

  keywords: [
    "AI Companion",
    "Gemini AI",
    "AI Chat",
    "Voice Assistant",
    "Camera AI",
    "3D Companion",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,

  themeColor: "#020617",

  colorScheme: "dark",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({
  children,
}: Readonly<RootLayoutProps>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body
        style={fontVariables}
        className="min-h-screen antialiased"
      >
        {children}
      </body>
    </html>
  );
}