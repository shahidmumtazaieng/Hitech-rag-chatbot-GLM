/**
 * Zep Memory Service — Persistent conversation memory
 *
 * This service runs Zep as an in-process lightweight memory store.
 * It provides:
 *   - Per-session conversation history (persisted to disk)
 *   - 2-day auto-deletion of old conversations
 *   - Conversation context extraction for follow-up queries
 *   - Facts/memory extraction from conversations
 *
 * Endpoints:
 *   POST /session          → Create or get session
 *   POST /memory           → Add user/assistant exchange
 *   GET  /memory/:sid      → Get session memory
 *   DELETE /memory/:sid    → Delete session
 *   GET  /health           → Health check
 *   POST /cleanup          → Force cleanup of expired sessions
 */

import { createServer } from "http";
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from "fs";
import { join } from "path";

const PORT = 3010;
const DATA_DIR = join(import.meta.dir, "data");
const SESSION_TTL_MS = 2 * 24 * 60 * 60 * 1000; // 2 days
const MAX_MESSAGES = 20;
const CLEANUP_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

// ============================================
// Types
// ============================================

interface Message {
  role: "user" | "assistant";
  content: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface Session {
  sessionId: string;
  messages: Message[];
  facts: string[];
  metadata: Record<string, unknown>;
  createdAt: string;
  lastActiveAt: string;
  productInterests: string[];
  intentCounts: Record<string, number>;
}

// ============================================
// File-based Session Storage
// ============================================

// Ensure data directory exists
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

function sessionPath(sid: string): string {
  // Sanitize sid for filesystem
  const safe = sid.replace(/[^a-zA-Z0-9_-]/g, "_");
  return join(DATA_DIR, `${safe}.json`);
}

function loadSession(sid: string): Session | null {
  const path = sessionPath(sid);
  if (!existsSync(path)) return null;
  try {
    const raw = readFileSync(path, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveSession(session: Session): void {
  const path = sessionPath(session.sessionId);
  writeFileSync(path, JSON.stringify(session, null, 2), "utf-8");
}

function deleteSessionFile(sid: string): boolean {
  const path = sessionPath(sid);
  if (existsSync(path)) {
    unlinkSync(path);
    return true;
  }
  return false;
}

// ============================================
// Auto-cleanup: delete sessions older than 2 days
// ============================================

function cleanupExpiredSessions(): number {
  let deleted = 0;
  const now = Date.now();
  try {
    const files = readdirSync(DATA_DIR).filter(f => f.endsWith(".json"));
    for (const file of files) {
      const path = join(DATA_DIR, file);
      try {
        const raw = readFileSync(path, "utf-8");
        const session: Session = JSON.parse(raw);
        const lastActive = new Date(session.lastActiveAt).getTime();
        if (now - lastActive > SESSION_TTL_MS) {
          unlinkSync(path);
          deleted++;
          console.log(`[ZepMemory] Auto-deleted expired session: ${session.sessionId}`);
        }
      } catch {
        // Skip corrupt files
      }
    }
  } catch (err) {
    console.error("[ZepMemory] Cleanup error:", err);
  }
  return deleted;
}

// Run cleanup periodically
setInterval(() => {
  const deleted = cleanupExpiredSessions();
  if (deleted > 0) {
    console.log(`[ZepMemory] Cleanup: deleted ${deleted} expired sessions`);
  }
}, CLEANUP_INTERVAL_MS);

// Run once at startup
cleanupExpiredSessions();

// ============================================
// Memory Extraction (lightweight, no LLM needed)
// ============================================

function extractFactsFromExchange(userMsg: string, assistantMsg: string, existingFacts: string[]): string[] {
  const facts = [...existingFacts];
  
  // Extract product interests from assistant messages
  const productPatterns = [
    /\b(chain\s*link|welded\s*mesh|palisade|anti[- ]climb|anti[- ]drone|ornamental|bow\s*top|spike|decorative|temporary|heras|crowd|jersey|guard\s*rail|sliding\s*gate|swing\s*gate|gate\s*automation|parking\s*lock|cable\s*tray|powder\s*coating|laser\s*cutting)\b/gi,
    /\b(3d50|3d38|3d\s*extra|2d656|2d868|secure\s*476|security\s*mesh)\b/gi,
  ];
  
  for (const pattern of productPatterns) {
    const matches = assistantMsg.match(pattern);
    if (matches) {
      for (const m of matches) {
        const normalized = m.toLowerCase().trim();
        if (!facts.some(f => f.toLowerCase().includes(normalized))) {
          facts.push(`Interested in: ${m}`);
        }
      }
    }
  }

  // Extract intent signals
  if (/need|want|looking\s*for|interested/i.test(userMsg)) {
    const productInMsg = userMsg.match(/\b[\w\s]+(?:fence|gate|barrier|mesh|coating)\b/i);
    if (productInMsg && !facts.some(f => f.toLowerCase().includes(productInMsg[0].toLowerCase()))) {
      facts.push(`Looking for: ${productInMsg[0]}`);
    }
  }

  // Keep only last 20 facts
  return facts.slice(-20);
}

// ============================================
// HTTP Server
// ============================================

const server = createServer(async (req, res) => {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || "/", `http://localhost:${PORT}`);
  
  try {
    // ── Health check ──
    if (url.pathname === "/health" && req.method === "GET") {
      const files = readdirSync(DATA_DIR).filter(f => f.endsWith(".json"));
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        status: "healthy",
        service: "Zep Memory Service",
        sessions: files.length,
        ttl: "2 days",
        storage: "file",
      }));
      return;
    }

    // ── Force cleanup ──
    if (url.pathname === "/cleanup" && req.method === "POST") {
      const deleted = cleanupExpiredSessions();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ deleted }));
      return;
    }

    // ── Create or get session ──
    if (url.pathname === "/session" && req.method === "POST") {
      const body = await readBody(req);
      const { sessionId, metadata } = JSON.parse(body || "{}");
      
      if (!sessionId) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "sessionId is required" }));
        return;
      }

      let session = loadSession(sessionId);
      if (!session) {
        session = {
          sessionId,
          messages: [],
          facts: [],
          metadata: metadata || {},
          createdAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
          productInterests: [],
          intentCounts: {},
        };
        saveSession(session);
        console.log(`[ZepMemory] Session created: ${sessionId}`);
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, session }));
      return;
    }

    // ── Add memory (user-assistant exchange) ──
    if (url.pathname === "/memory" && req.method === "POST") {
      const body = await readBody(req);
      const { sessionId, userMessage, assistantMessage, metadata } = JSON.parse(body || "{}");
      
      if (!sessionId || !userMessage || !assistantMessage) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "sessionId, userMessage, and assistantMessage are required" }));
        return;
      }

      let session = loadSession(sessionId);
      if (!session) {
        session = {
          sessionId,
          messages: [],
          facts: [],
          metadata: {},
          createdAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
          productInterests: [],
          intentCounts: {},
        };
      }

      const now = new Date().toISOString();
      
      // Add messages
      session.messages.push({
        role: "user",
        content: userMessage,
        metadata: {},
        createdAt: now,
      });
      session.messages.push({
        role: "assistant",
        content: assistantMessage,
        metadata: metadata || {},
        createdAt: now,
      });

      // Trim old messages
      if (session.messages.length > MAX_MESSAGES * 2) {
        session.messages = session.messages.slice(-MAX_MESSAGES * 2);
      }

      // Extract facts
      session.facts = extractFactsFromExchange(userMessage, assistantMessage, session.facts);

      // Track metadata
      if (metadata?.intent) {
        session.intentCounts[metadata.intent as string] = (session.intentCounts[metadata.intent as string] || 0) + 1;
      }
      if (metadata?.product && !session.productInterests.includes(metadata.product as string)) {
        session.productInterests.push(metadata.product as string);
      }

      session.lastActiveAt = now;
      saveSession(session);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, messageCount: session.messages.length, facts: session.facts }));
      return;
    }

    // ── Get session memory ──
    if (url.pathname.startsWith("/memory/") && req.method === "GET") {
      const sid = url.pathname.split("/memory/")[1];
      const session = loadSession(sid);
      
      if (!session) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Session not found" }));
        return;
      }

      const lastN = parseInt(url.searchParams.get("lastN") || "20", 10);
      const messages = session.messages.slice(-lastN);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        sessionId: session.sessionId,
        messages,
        facts: session.facts,
        productInterests: session.productInterests,
        intentCounts: session.intentCounts,
        metadata: session.metadata,
        createdAt: session.createdAt,
        lastActiveAt: session.lastActiveAt,
      }));
      return;
    }

    // ── Delete session ──
    if (url.pathname.startsWith("/memory/") && req.method === "DELETE") {
      const sid = url.pathname.split("/memory/")[1];
      const deleted = deleteSessionFile(sid);
      
      res.writeHead(deleted ? 200 : 404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: deleted }));
      return;
    }

    // ── List sessions ──
    if (url.pathname === "/sessions" && req.method === "GET") {
      const files = readdirSync(DATA_DIR).filter(f => f.endsWith(".json"));
      const sessions = files.map(f => {
        try {
          const raw = readFileSync(join(DATA_DIR, f), "utf-8");
          const s: Session = JSON.parse(raw);
          return {
            sessionId: s.sessionId,
            messageCount: s.messages.length,
            lastActiveAt: s.lastActiveAt,
            productInterests: s.productInterests,
          };
        } catch {
          return null;
        }
      }).filter(Boolean);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ sessions }));
      return;
    }

    // ── 404 ──
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  } catch (err) {
    console.error("[ZepMemory] Request error:", err);
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Internal server error" }));
  }
});

function readBody(req: import("http").IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", reject);
  });
}

server.listen(PORT, () => {
  console.log(`[ZepMemory] Service running on port ${PORT}`);
  console.log(`[ZepMemory] Data directory: ${DATA_DIR}`);
  console.log(`[ZepMemory] Session TTL: 2 days`);
  console.log(`[ZepMemory] Cleanup interval: 30 minutes`);
  
  // Initial cleanup
  cleanupExpiredSessions();
});
