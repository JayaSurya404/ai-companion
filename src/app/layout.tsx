import type {
  CSSProperties,
  ReactNode,
} from "react";
import type {
  Metadata,
  Viewport,
} from "next";

import { PWAProvider } from "@/components/pwa/pwa-provider";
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

  manifest: "/manifest.webmanifest",

  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AI Companion",
  },

  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },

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
  viewportFit: "cover",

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
        <PWAProvider>{children}</PWAProvider>
      </body>
    </html>
  );
}