/**
 * Session Memory Service - Per-User Conversation Isolation
 * 
 * Architecture:
 * 1. Zep Server (if running) → Persistent, cross-server memory
 * 2. In-Memory Map → Fallback when Zep is unavailable
 * 
 * Each visitor gets a unique sessionId stored in their browser localStorage.
 * Sessions are completely isolated — no cross-user conversation leaking.
 * 
 * Zep API (v2 SDK):
 * - zep.memory.addSession({ sessionId }) → Create session
 * - zep.memory.get(sessionId) → Get memory (messages, facts, summary)
 * - zep.memory.add(sessionId, { messages }) → Add messages
 * - zep.memory.getSession(sessionId) → Get session info
 */

// NOTE: Zep SDK is imported dynamically to avoid crashes when the server is unavailable

// ============================================
// Configuration
// ============================================

const ZEP_API_URL = process.env.ZEP_API_URL || 'http://localhost:3010';
const ZEP_API_KEY = process.env.ZEP_API_KEY || undefined;
const MAX_HISTORY_MESSAGES = 20; // Max messages to keep per session
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours TTL for in-memory sessions

// ============================================
// Types
// ============================================

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

export interface SessionData {
  sessionId: string;
  messages: ConversationMessage[];
  metadata: Record<string, unknown>;
  createdAt: Date;
  lastActiveAt: Date;
  intentCounts: Record<string, number>;
  productInterests: string[];
}

// ============================================
// In-Memory Fallback Store
// ============================================

const memoryStore = new Map<string, SessionData>();

// Cleanup expired sessions every 30 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, session] of memoryStore.entries()) {
    if (now - session.lastActiveAt.getTime() > SESSION_TTL_MS) {
      memoryStore.delete(key);
    }
  }
}, 30 * 60 * 1000);

// ============================================
// Zep Client (Singleton with lazy init)
// ============================================

let zepClient: any = null;
let zepAvailable = false;
let zepChecked = false;
let zepCheckPromise: Promise<any | null> | null = null;

/**
 * Run an async function with a timeout.
 * Returns null if the function times out or throws.
 */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

async function getZepClient(): Promise<any | null> {
  if (zepChecked) return zepAvailable ? zepClient : null;
  
  // Prevent multiple concurrent checks
  if (zepCheckPromise) return zepCheckPromise;
  
  zepCheckPromise = (async () => {
    try {
      // Skip Zep if URL is localhost and we can't connect (fast check)
      if (ZEP_API_URL.includes('localhost') || ZEP_API_URL.includes('127.0.0.1')) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 2000);
          await fetch(`${ZEP_API_URL}/health`, { signal: controller.signal });
          clearTimeout(timeoutId);
        } catch {
          console.warn('[SessionMemory] Zep server not reachable at', ZEP_API_URL, '— using in-memory fallback');
          zepAvailable = false;
          zepClient = null;
          return null;
        }
      }
      
      // Dynamic import to avoid crashes at module resolution time
      const { ZepClient } = await import('@getzep/zep-js');
      
      const options: ConstructorParameters<typeof ZepClient>[0] = {
        environment: ZEP_API_URL,
      };
      if (ZEP_API_KEY) {
        options.apiKey = ZEP_API_KEY;
      }
      
      zepClient = new ZepClient(options);
      
      // Test connection with 3-second timeout
      const result = await withTimeout(
        zepClient.memory.listSessions({ pageNumber: 1, pageSize: 1 }),
        3000
      );
      
      if (result === null) {
        console.warn('[SessionMemory] Zep connection timed out, using in-memory fallback');
        zepAvailable = false;
        zepClient = null;
        return null;
      }
      
      zepAvailable = true;
      console.log('[SessionMemory] ✅ Zep server connected at', ZEP_API_URL);
      return zepClient;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn('[SessionMemory] Zep not available, using in-memory fallback:', msg);
      zepAvailable = false;
      zepClient = null;
      return null;
    } finally {
      zepChecked = true;
      zepCheckPromise = null;
    }
  })();
  
  return zepCheckPromise;
}

// Check Zep availability periodically (every 5 min)
setInterval(() => { zepChecked = false; }, 5 * 60 * 1000);

// ============================================
// Session Management
// ============================================

/**
 * Validate and normalize a session ID.
 * Ensures the ID is safe and well-formed.
 */
export function validateSessionId(sessionId: string): string {
  if (!sessionId || typeof sessionId !== 'string') {
    return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }
  
  // Clean: only allow alphanumeric, underscore, hyphen
  const cleaned = sessionId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length < 4 || cleaned.length > 128) {
    return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }
  
  return cleaned;
}

/**
 * Create a new session ID for a visitor
 */
export function createSessionId(): string {
  return `hitech_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Ensure a session exists (create if not)
 */
export async function ensureSession(sessionId: string, metadata?: Record<string, unknown>): Promise<void> {
  const sid = validateSessionId(sessionId);
  
  // Try Zep first (with timeout)
  const zep = await getZepClient();
  if (zep) {
    try {
      // Check if session exists (with 3s timeout)
      const existing = await withTimeout(zep.memory.getSession(sid), 3000);
      if (existing) return; // Session exists
    } catch {
      // Session doesn't exist, create it
      try {
        const created = await withTimeout(
          zep.memory.addSession({
            sessionId: sid,
            metadata: {
              source: 'hitech-chatbot',
              createdAt: new Date().toISOString(),
              ...metadata,
            },
          }),
          3000
        );
        if (created) {
          console.log(`[SessionMemory] Zep session created: ${sid}`);
          return;
        }
      } catch (createError: unknown) {
        const msg = createError instanceof Error ? createError.message : String(createError);
        console.warn('[SessionMemory] Zep session creation failed:', msg);
      }
    }
  }
  
  // Fallback: ensure in-memory session
  if (!memoryStore.has(sid)) {
    memoryStore.set(sid, {
      sessionId: sid,
      messages: [],
      metadata: metadata || {},
      createdAt: new Date(),
      lastActiveAt: new Date(),
      intentCounts: {},
      productInterests: [],
    });
    console.log(`[SessionMemory] In-memory session created: ${sid}`);
  }
}

// ============================================
// Get Conversation History (for Chat Engine)
// ============================================

/**
 * Get conversation history for a session.
 * Returns messages in chronological order (oldest first).
 * Used by chat-engine.ts to provide context.
 */
export async function getHistory(sessionId: string): Promise<ConversationMessage[]> {
  const sid = validateSessionId(sessionId);
  
  // Try Zep first (with timeout)
  const zep = await getZepClient();
  if (zep) {
    try {
      const memory = await withTimeout(
        zep.memory.get(sid, { lastN: MAX_HISTORY_MESSAGES }),
        3000
      );
      if (memory && memory.messages && memory.messages.length > 0) {
        return memory.messages
          .filter((m): m is typeof m & { role: string; content: string } => 
            !!m.role && !!m.content
          )
          .map(m => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
            metadata: m.metadata || {},
            createdAt: m.createdAt ? new Date(m.createdAt) : undefined,
          }));
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn('[SessionMemory] Zep get history failed:', msg);
    }
  }
  
  // Fallback: in-memory
  const session = memoryStore.get(sid);
  if (session) {
    return session.messages.slice(-MAX_HISTORY_MESSAGES);
  }
  
  return [];
}

// ============================================
// Save Messages to Session
// ============================================

/**
 * Save a user-assistant exchange to the session.
 * Both messages are saved together for atomicity.
 */
export async function saveExchange(
  sessionId: string,
  userMessage: string,
  assistantMessage: string,
  metadata?: {
    intent?: string;
    product?: string;
    url?: string;
    usedPinecone?: boolean;
    usedTavily?: boolean;
  }
): Promise<void> {
  const sid = validateSessionId(sessionId);
  
  const now = new Date();
  const userMsg: ConversationMessage = {
    role: 'user',
    content: userMessage,
    createdAt: now,
  };
  const assistantMsg: ConversationMessage = {
    role: 'assistant',
    content: assistantMessage,
    metadata: metadata || {},
    createdAt: now,
  };
  
  // Try Zep first (with timeout)
  const zep = await getZepClient();
  if (zep) {
    try {
      const saved = await withTimeout(
        zep.memory.add(sid, {
          messages: [
            { role: 'user', roleType: 'user', content: userMessage, metadata: {} },
            { role: 'assistant', roleType: 'assistant', content: assistantMessage, metadata: metadata || {} },
          ],
        }),
        3000
      );
      if (saved) return;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn('[SessionMemory] Zep save failed, using fallback:', msg);
    }
  }
  
  // Fallback: in-memory
  let session = memoryStore.get(sid);
  if (!session) {
    session = {
      sessionId: sid,
      messages: [],
      metadata: {},
      createdAt: now,
      lastActiveAt: now,
      intentCounts: {},
      productInterests: [],
    };
    memoryStore.set(sid, session);
  }
  
  session.messages.push(userMsg, assistantMsg);
  session.lastActiveAt = now;
  
  // Track intent and product interests
  if (metadata?.intent) {
    session.intentCounts[metadata.intent] = (session.intentCounts[metadata.intent] || 0) + 1;
  }
  if (metadata?.product && !session.productInterests.includes(metadata.product)) {
    session.productInterests.push(metadata.product);
  }
  
  // Trim old messages
  if (session.messages.length > MAX_HISTORY_MESSAGES * 2) {
    session.messages = session.messages.slice(-MAX_HISTORY_MESSAGES * 2);
  }
}

// ============================================
// Get Session Info (for analytics/debugging)
// ============================================

export async function getSessionInfo(sessionId: string): Promise<SessionData | null> {
  const sid = validateSessionId(sessionId);
  
  // Try Zep
  const zep = await getZepClient();
  if (zep) {
    try {
      const zepSession = await zep.memory.getSession(sid);
      const memory = await zep.memory.get(sid);
      return {
        sessionId: sid,
        messages: (memory.messages || []).map(m => ({
          role: (m.role || 'user') as 'user' | 'assistant',
          content: m.content || '',
          metadata: m.metadata || {},
          createdAt: m.createdAt ? new Date(m.createdAt) : undefined,
        })),
        metadata: zepSession.metadata || {},
        createdAt: zepSession.createdAt ? new Date(zepSession.createdAt) : new Date(),
        lastActiveAt: zepSession.updatedAt ? new Date(zepSession.updatedAt) : new Date(),
        intentCounts: (zepSession.metadata?.intentCounts as Record<string, number>) || {},
        productInterests: (zepSession.metadata?.productInterests as string[]) || [],
      };
    } catch {
      // Fall through to in-memory
    }
  }
  
  // Fallback: in-memory
  return memoryStore.get(sid) || null;
}

// ============================================
// List Active Sessions (for admin/debug)
// ============================================

export async function listActiveSessions(): Promise<Array<{ sessionId: string; lastActiveAt: Date; messageCount: number }>> {
  const results: Array<{ sessionId: string; lastActiveAt: Date; messageCount: number }> = [];
  
  // Try Zep
  const zep = await getZepClient();
  if (zep) {
    try {
      let page = 1;
      let hasMore = true;
      while (hasMore) {
        const response = await zep.memory.listSessions({ pageNumber: page, pageSize: 50 });
        for (const s of response.sessions || []) {
          if (s.sessionId) {
            results.push({
              sessionId: s.sessionId,
              lastActiveAt: s.updatedAt ? new Date(s.updatedAt) : new Date(),
              messageCount: 0, // Would need extra call per session
            });
          }
        }
        hasMore = (response.sessions || []).length >= 50;
        page++;
        if (page > 10) break; // Safety limit
      }
      return results;
    } catch {
      // Fall through
    }
  }
  
  // Fallback: in-memory
  for (const [sid, session] of memoryStore.entries()) {
    results.push({
      sessionId: sid,
      lastActiveAt: session.lastActiveAt,
      messageCount: session.messages.length,
    });
  }
  
  return results.sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime());
}

// ============================================
// Delete Session (for cleanup/privacy)
// ============================================

export async function deleteSession(sessionId: string): Promise<boolean> {
  const sid = validateSessionId(sessionId);
  
  // Try Zep
  const zep = await getZepClient();
  if (zep) {
    try {
      await zep.memory.delete(sid);
      console.log(`[SessionMemory] Zep session deleted: ${sid}`);
      return true;
    } catch {
      // Fall through
    }
  }
  
  // Fallback: in-memory
  return memoryStore.delete(sid);
}

// ============================================
// Health Check
// ============================================

export function getMemoryStatus(): {
  zepAvailable: boolean;
  zepUrl: string;
  inMemorySessions: number;
  storage: 'zep' | 'memory' | 'both';
} {
  return {
    zepAvailable,
    zepUrl: ZEP_API_URL,
    inMemorySessions: memoryStore.size,
    storage: zepAvailable ? 'zep' : 'memory',
  };
}
