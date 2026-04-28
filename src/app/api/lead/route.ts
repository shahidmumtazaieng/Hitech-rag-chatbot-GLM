import { NextRequest, NextResponse } from "next/server";
import {
  validateSessionId,
  createSessionId,
  ensureSession,
} from "@/lib/session-memory";

// ============================================
// POST /api/lead — Create session with lead info
// Validates visitor info and creates/updates a session
// ============================================

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fullName, email, phone, company, inquiryType } = body;

    // Validate required fields
    if (!fullName || typeof fullName !== "string" || fullName.trim().length < 2) {
      return NextResponse.json(
        { error: "Full name is required (min 2 characters)" },
        { status: 400 }
      );
    }

    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Valid email address is required" },
        { status: 400 }
      );
    }

    if (!phone || typeof phone !== "string" || !/^[\d\s\-+().]{7,20}$/.test(phone)) {
      return NextResponse.json(
        { error: "Valid phone number is required" },
        { status: 400 }
      );
    }

    // Create or validate session ID
    const sessionId = createSessionId();

    // Ensure session exists with lead metadata
    await ensureSession(sessionId, {
      leadName: fullName.trim(),
      leadEmail: email.trim().toLowerCase(),
      leadPhone: phone,
      company: company?.trim() || "",
      inquiryType: inquiryType || "",
      source: "hitech-chatbot",
    });

    console.log(`[Lead API] New lead: ${fullName} (${email}) — Session: ${sessionId}`);

    return NextResponse.json({
      success: true,
      sessionId,
      message: "Session created successfully",
    });
  } catch (error) {
    console.error("[Lead API] Error:", error);
    return NextResponse.json(
      { error: "Failed to create session. Please try again." },
      { status: 500 }
    );
  }
}
