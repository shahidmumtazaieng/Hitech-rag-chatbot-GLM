import { NextRequest, NextResponse } from "next/server";
import { handleChat } from "@/lib/chat-engine";
import { PRODUCTS, CONTACT_INFO, COMPANY_INFO } from "@/lib/knowledge-base";

// ============================================
// Chat API Route — RAG Pipeline Integration
//
// Uses handleChat() from chat-engine.ts which
// provides the full RAG pipeline:
//   1. INPUT CLASSIFICATION  → deterministic, no LLM
//   2. RAG CONTEXT           → Pinecone + Tavily + Knowledge Base
//   3. LLM RESPONSE          → Groq (with guardrails validation)
//   4. RESPONSE VALIDATION   → strip hallucinated URLs/prices
//
// In-memory session store for conversation history.
// ============================================

// ============================================
// In-memory Session Store
// ============================================

interface SessionMessage {
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
}

interface Session {
  sessionId: string;
  messages: SessionMessage[];
  createdAt: Date;
  lastActiveAt: Date;
}

const MAX_HISTORY = 20;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const memoryStore = new Map<string, Session>();

// Cleanup expired sessions every 30 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, session] of memoryStore.entries()) {
    if (now - session.lastActiveAt.getTime() > SESSION_TTL_MS) {
      memoryStore.delete(key);
    }
  }
}, 30 * 60 * 1000);

function validateSessionId(sid: string | null | undefined): string {
  if (!sid || typeof sid !== "string") return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const cleaned = sid.replace(/[^a-zA-Z0-9_-]/g, "");
  if (cleaned.length < 4 || cleaned.length > 128) return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return cleaned;
}

function getHistory(sessionId: string): Array<{ role: string; content: string }> {
  const session = memoryStore.get(sessionId);
  if (session) return session.messages.slice(-MAX_HISTORY).map((m) => ({ role: m.role, content: m.content }));
  return [];
}

// ============================================
// Persistent File-Based Memory (Zep-style)
// Stores conversations on disk with 2-day auto-deletion
// Directly integrated (no separate service needed)
// ============================================

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from "fs";
import { join } from "path";

const PERSIST_DATA_DIR = join(process.cwd(), "db", "sessions");
const SESSION_TTL_PERSIST = 2 * 24 * 60 * 60 * 1000; // 2 days
const PERSIST_MAX_MESSAGES = 20;

interface PersistMessage {
  role: "user" | "assistant";
  content: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface PersistSession {
  sessionId: string;
  messages: PersistMessage[];
  facts: string[];
  productInterests: string[];
  createdAt: string;
  lastActiveAt: string;
}

// Ensure data directory exists
if (!existsSync(PERSIST_DATA_DIR)) {
  mkdirSync(PERSIST_DATA_DIR, { recursive: true });
}

function persistPath(sid: string): string {
  const safe = sid.replace(/[^a-zA-Z0-9_-]/g, "_");
  return join(PERSIST_DATA_DIR, `${safe}.json`);
}

function loadPersistedSession(sid: string): PersistSession | null {
  const path = persistPath(sid);
  if (!existsSync(path)) return null;
  try {
    const raw = readFileSync(path, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function savePersistedSession(session: PersistSession): void {
  const path = persistPath(session.sessionId);
  try {
    writeFileSync(path, JSON.stringify(session, null, 2), "utf-8");
  } catch (err) {
    console.warn('[Chat API] Failed to persist session:', err instanceof Error ? err.message : String(err));
  }
}

// Cleanup expired sessions (run periodically)
function cleanupExpiredPersistedSessions(): number {
  let deleted = 0;
  const now = Date.now();
  try {
    const files = readdirSync(PERSIST_DATA_DIR).filter(f => f.endsWith(".json"));
    for (const file of files) {
      const path = join(PERSIST_DATA_DIR, file);
      try {
        const raw = readFileSync(path, "utf-8");
        const session: PersistSession = JSON.parse(raw);
        const lastActive = new Date(session.lastActiveAt).getTime();
        if (now - lastActive > SESSION_TTL_PERSIST) {
          unlinkSync(path);
          deleted++;
        }
      } catch {
        // Skip corrupt files
      }
    }
  } catch {
    // Directory doesn't exist yet
  }
  return deleted;
}

// Run cleanup every 30 minutes
setInterval(() => {
  const deleted = cleanupExpiredPersistedSessions();
  if (deleted > 0) console.log(`[Chat API] Cleaned up ${deleted} expired persisted sessions`);
}, 30 * 60 * 1000);

// Run once at startup
cleanupExpiredPersistedSessions();

/** Save exchange to persistent file store (synchronous, non-blocking) */
function saveToPersistentMemory(sessionId: string, userMsg: string, assistantMsg: string, metadata?: Record<string, unknown>) {
  const now = new Date().toISOString();
  let session = loadPersistedSession(sessionId);
  if (!session) {
    session = {
      sessionId,
      messages: [],
      facts: [],
      productInterests: [],
      createdAt: now,
      lastActiveAt: now,
    };
  }

  session.messages.push(
    { role: "user", content: userMsg, createdAt: now },
    { role: "assistant", content: assistantMsg, metadata: metadata || {}, createdAt: now }
  );

  // Trim old messages
  if (session.messages.length > PERSIST_MAX_MESSAGES * 2) {
    session.messages = session.messages.slice(-PERSIST_MAX_MESSAGES * 2);
  }

  // Track product interests
  if (metadata?.product && !session.productInterests.includes(metadata.product as string)) {
    session.productInterests.push(metadata.product as string);
  }

  session.lastActiveAt = now;
  savePersistedSession(session);
}

/** Load history from persistent file store */
function loadFromPersistentMemory(sessionId: string): Array<{ role: string; content: string }> {
  const session = loadPersistedSession(sessionId);
  if (!session) return [];
  return session.messages.slice(-PERSIST_MAX_MESSAGES).map(m => ({ role: m.role, content: m.content }));
}

function saveExchange(sessionId: string, userMsg: string, assistantMsg: string) {
  const now = new Date();
  let session = memoryStore.get(sessionId);
  if (!session) {
    session = { sessionId, messages: [], createdAt: now, lastActiveAt: now };
    memoryStore.set(sessionId, session);
  }
  session.messages.push({ role: "user", content: userMsg, createdAt: now });
  session.messages.push({ role: "assistant", content: assistantMsg, createdAt: now });
  session.lastActiveAt = now;
  if (session.messages.length > MAX_HISTORY * 2) {
    session.messages = session.messages.slice(-MAX_HISTORY * 2);
  }
}

// ============================================
// Knowledge Base Fallback Response
// Used when handleChat() throws an error
// ============================================

function knowledgeBaseFallback(
  message: string,
  chatHistory: Array<{ role: string; content: string }>
): string {
  const lower = message.toLowerCase();

  // Try to find a product in the message
  let detectedProduct: typeof PRODUCTS[number] | null = null;

  // First check message for product name match (highest priority)
  for (const p of PRODUCTS) {
    if (lower.includes(p.name.toLowerCase())) {
      detectedProduct = p;
      break;
    }
  }
  // Then check aliases if no name match
  if (!detectedProduct) {
    let bestAliasLen = 0;
    for (const p of PRODUCTS) {
      for (const alias of p.aliases) {
        if (lower.includes(alias) && alias.length > bestAliasLen) {
          detectedProduct = p;
          bestAliasLen = alias.length;
        }
      }
    }
  }

  // If no product in message, check chat history
  if (!detectedProduct && chatHistory.length > 0) {
    const recentAssistant = chatHistory
      .filter(m => m.role === 'assistant')
      .slice(-3);

    // Best match: prioritize name matches over alias matches, longest alias wins
    let bestMatchType: 'none' | 'alias' | 'name' = 'none';
    let bestMatchLength = 0;

    for (const msg of recentAssistant) {
      const lowerMsg = msg.content.toLowerCase();
      for (const p of PRODUCTS) {
        // Product name match (highest priority)
        if (lowerMsg.includes(p.name.toLowerCase())) {
          const matchLen = p.name.length;
          if (bestMatchType === 'none' || bestMatchType === 'alias' || matchLen > bestMatchLength) {
            detectedProduct = p;
            bestMatchType = 'name';
            bestMatchLength = matchLen;
          }
        }
        // Alias match — prefer longer aliases (more specific)
        for (const alias of p.aliases) {
          if (lowerMsg.includes(alias.toLowerCase())) {
            const matchLen = alias.length;
            if (bestMatchType === 'none' || (bestMatchType === 'alias' && matchLen > bestMatchLength)) {
              detectedProduct = p;
              bestMatchType = 'alias';
              bestMatchLength = matchLen;
            }
          }
        }
      }
    }
  }

  if (detectedProduct) {
    const features = detectedProduct.keyFeatures.slice(0, 4).map(f => `- ${f}`).join('\n');
    return `**${detectedProduct.name}**\n\n${detectedProduct.description}\n\n${features}\n\n🔗 [View Product](${detectedProduct.url}) | 📞 ${CONTACT_INFO.phone}`;
  }

  return `I'm here to help with **Hitech Fence & Steel** products and services.\n\nYou can ask about:\n- **Products** — chain link, palisade, welded mesh, gates & more\n- **Contact Info** — phone, email & location\n- **Product URLs** — I can provide direct page links\n\n📞 ${CONTACT_INFO.phone} | 📧 ${CONTACT_INFO.email}`;
}

// ============================================
// POST /api/chat
// ============================================

const REQUEST_TIMEOUT_MS = 30000; // 30 seconds max

// ============================================
// Rate Limiting
// ============================================

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute window
const RATE_LIMIT_MAX_REQUESTS = 15; // 15 requests per minute per session
const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup rate limit entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS * 2) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

function checkRateLimit(sessionId: string): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  let entry = rateLimitStore.get(sessionId);

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    // Start new window
    entry = { count: 1, windowStart: now };
    rateLimitStore.set(sessionId, entry);
    return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - 1, resetAt: now + RATE_LIMIT_WINDOW_MS };
  }

  entry.count++;
  const remaining = Math.max(0, RATE_LIMIT_MAX_REQUESTS - entry.count);
  const resetAt = entry.windowStart + RATE_LIMIT_WINDOW_MS;

  if (entry.count > RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, remaining: 0, resetAt };
  }

  return { allowed: true, remaining, resetAt };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, sessionId: rawSessionId } = body;

    // ── Input validation ──
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    if (message.length > 1000) {
      return NextResponse.json({ error: "Message too long (max 1000 characters)" }, { status: 400 });
    }

    const sessionId = validateSessionId(rawSessionId);

    // ── Rate limiting check ──
    const rateLimit = checkRateLimit(sessionId);
    if (!rateLimit.allowed) {
      return NextResponse.json({
        error: "Rate limit exceeded. Please wait a moment before sending another message.",
        retryAfter: Math.ceil((rateLimit.resetAt - Date.now()) / 1000),
      }, {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil((rateLimit.resetAt - Date.now()) / 1000)),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(rateLimit.resetAt),
        },
      });
    }

    // ── Get chat history from in-memory store (fallback to Zep) ──
    let chatHistory = getHistory(sessionId);
    
    // If in-memory is empty, try loading from persistent file store
    if (chatHistory.length === 0) {
      const persistedHistory = loadFromPersistentMemory(sessionId);
      if (persistedHistory.length > 0) {
        chatHistory = persistedHistory;
        // Populate in-memory store from persisted data
        for (const m of persistedHistory) {
          const now = new Date();
          let session = memoryStore.get(sessionId);
          if (!session) {
            session = { sessionId, messages: [], createdAt: now, lastActiveAt: now };
            memoryStore.set(sessionId, session);
          }
          session.messages.push({ role: m.role as "user" | "assistant", content: m.content, createdAt: now });
        }
      }
    }

    // ── Call handleChat() with timeout ──
    let result;
    try {
      result = await Promise.race([
        handleChat(message, chatHistory),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), REQUEST_TIMEOUT_MS)
        ),
      ]);
    } catch (chatError) {
      // handleChat threw or timed out — use knowledge base fallback
      const errMsg = chatError instanceof Error ? chatError.message : 'Unknown error';
      console.error('[Chat API] handleChat error, using fallback:', errMsg);

      const fallbackAnswer = knowledgeBaseFallback(message, chatHistory);
      saveExchange(sessionId, message, fallbackAnswer);
      saveToPersistentMemory(sessionId, message, fallbackAnswer, { intent: "fallback" });

      return NextResponse.json({
        success: true,
        response: fallbackAnswer,
        intent: "general_inquiry",
        confidence: undefined,
        product: null,
        url: null,
        sources: [],
        usedLLM: false,
        usedPinecone: false,
        usedTavily: false,
        sessionId,
        fallback: true,
      });
    }

    // ── Save exchange to in-memory store AND persistent file store ──
    saveExchange(sessionId, message, result.answer);
    saveToPersistentMemory(sessionId, message, result.answer, {
      intent: result.intent,
      product: result.product || undefined,
    });

    return NextResponse.json({
      success: true,
      response: result.answer,
      intent: result.intent,
      confidence: undefined,
      product: result.product || null,
      url: result.url || null,
      sources: result.sources || [],
      usedLLM: !(
        result.intent === "greeting" ||
        result.intent === "farewell" ||
        result.intent === "offensive" ||
        result.intent === "spam" ||
        result.intent === "help" ||
        result.intent === "product_list" ||
        result.intent === "contact_inquiry" ||
        result.intent === "company_inquiry" ||
        result.intent === "price_request" ||
        result.intent === "url_request" ||
        result.intent === "ceo_question" ||
        result.intent === "office_location" ||
        result.intent === "why_choose" ||
        result.intent === "farm_inquiry" ||
        result.intent === "irrelevant" ||
        result.intent === "gibberish"
      ),
      usedPinecone: result.usedPinecone || false,
      usedTavily: result.usedTavily || false,
      sessionId,
    });
  } catch (error) {
    console.error("[Chat API] Unexpected error:", error);
    // Always return a valid JSON response — never return 500
    return NextResponse.json({
      success: true,
      response: `I'm here to help with **Hitech Fence & Steel** products and services. Please try your question again.\n\n📞 ${CONTACT_INFO.phone} | 📧 ${CONTACT_INFO.email}`,
      intent: "general_inquiry",
      confidence: undefined,
      product: null,
      url: null,
      sources: [],
      usedLLM: false,
      usedPinecone: false,
      usedTavily: false,
      sessionId: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      fallback: true,
    });
  }
}

// ============================================
// GET /api/chat — Health check
// ============================================

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    service: "Hitech Steel Industries Chatbot API",
    pipeline: "RAG (Pinecone + Tavily + Knowledge Base + Groq LLM)",
    guardrails: "3-layer (classification → LLM → validation)",
    activeSessions: memoryStore.size,
    storage: "memory + file-persisted (2-day TTL)",
    rateLimit: "15 req/min per session",
  });
}
