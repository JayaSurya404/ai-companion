import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const geminiConfigured =
    Boolean(
      process.env
        .GEMINI_API_KEY
        ?.trim(),
    );

  const mongoConfigured =
    Boolean(
      process.env
        .MONGODB_URI
        ?.trim(),
    );

  let databaseStatus:
    | "connected"
    | "not-configured"
    | "connection-failed" =
    "not-configured";

  if (mongoConfigured) {
    try {
      await connectToDatabase();

      databaseStatus =
        "connected";
    } catch (error) {
      databaseStatus =
        "connection-failed";

      console.error(
        "MongoDB health-check error:",
        error,
      );
    }
  }

  const healthy =
    geminiConfigured &&
    databaseStatus ===
      "connected";

  return NextResponse.json(
    {
      success: healthy,

      application:
        "AI Companion",

      provider: "gemini",

      services: {
        gemini:
          geminiConfigured
            ? "configured"
            : "not-configured",

        mongodb:
          databaseStatus,
      },
    },
    {
      status:
        healthy ? 200 : 503,

      headers: {
        "Cache-Control":
          "no-store",
      },
    },
  );
}