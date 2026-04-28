/**
 * /api/chat/sync — Proxy to /api/chat
 * The standalone widget references /api/chat/sync
 * This route simply re-uses the main chat handler
 */

import { NextRequest, NextResponse } from "next/server";
import { handleChat } from "@/lib/chat-engine";
import {
  validateSessionId,
  createSessionId,
  ensureSession,
  getHistory,
  saveExchange,
  getMemoryStatus,
} from "@/lib/session-memory";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, sessionId: rawSessionId, leadInfo } = body;

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    if (message.length > 1000) {
      return NextResponse.json(
        { error: "Message too long (max 1000 characters)" },
        { status: 400 }
      );
    }

    const sessionId = rawSessionId
      ? validateSessionId(rawSessionId)
      : createSessionId();

    await ensureSession(sessionId, leadInfo ? {
      leadName: leadInfo.fullName,
      leadEmail: leadInfo.email,
      leadPhone: leadInfo.phone,
    } : undefined);

    const history = await getHistory(sessionId);
    const result = await handleChat(message, history);

    await saveExchange(sessionId, message, result.answer, {
      intent: result.intent,
      product: result.product || undefined,
      url: result.url || undefined,
      usedPinecone: result.usedPinecone,
      usedTavily: result.usedTavily,
    });

    return NextResponse.json({
      success: true,
      response: result.answer,
      intent: result.intent,
      product: result.product || null,
      url: result.url || null,
      sources: result.sources || [],
      sessionId,
    });
  } catch (error) {
    console.error("[Chat Sync API] Error:", error);
    return NextResponse.json(
      { error: "Failed to process your message. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET() {
  const status = getMemoryStatus();
  return NextResponse.json({
    status: "healthy",
    service: "Hitech Steel Industries Chatbot API (Sync)",
    version: "3.0.0",
    memory: status,
  });
}
