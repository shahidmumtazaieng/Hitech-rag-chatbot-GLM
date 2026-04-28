import { NextRequest, NextResponse } from "next/server";

// ============================================
// Talk to Human API — Direct (No Mini-Service)
// ============================================

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, notes, leadInfo } = body;

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400 }
      );
    }

    console.log(`[TalkToHuman] Escalation requested for session: ${sessionId}`);
    console.log(`[TalkToHuman] Lead: ${leadInfo?.fullName || "Unknown"} (${leadInfo?.email || "no email"})`);
    console.log(`[TalkToHuman] Notes: ${notes || "None"}`);

    return NextResponse.json({
      success: true,
      message: "Escalation request received. A representative will be in touch shortly.",
    });
  } catch (error) {
    console.error("[TalkToHuman API] Error:", error);
    return NextResponse.json(
      { error: "Failed to process escalation." },
      { status: 500 }
    );
  }
}
