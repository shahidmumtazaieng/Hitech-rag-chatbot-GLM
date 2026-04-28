/**
 * Chat Engine Mini-Service
 * 
 * Runs the heavy chat engine (RAG + LLM + Memory) in a separate process
 * on port 3001. This avoids Next.js Turbopack crashes with native modules
 * like z-ai-web-dev-sdk.
 * 
 * Endpoints:
 * - POST /chat          → Main chat handler
 * - POST /talk-to-human → Escalation handler  
 * - GET  /health        → Health check
 */

// Load environment variables from parent .env
import { config } from 'dotenv';
config({ path: '../../.env' });

import { createServer, IncomingMessage, ServerResponse } from 'http';

// Import the chat engine and session memory from the parent project
// We use dynamic import to resolve TypeScript paths
const PORT = 3001;

// ============================================
// Request/Response Helpers
// ============================================

function parseBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

function sendJSON(res: ServerResponse, statusCode: number, data: unknown) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function sendError(res: ServerResponse, statusCode: number, message: string) {
  sendJSON(res, statusCode, { error: message });
}

// ============================================
// Lazy-loaded modules (loaded on first request)
// ============================================

let chatEngine: typeof import('../../src/lib/chat-engine') | null = null;
let sessionMemory: typeof import('../../src/lib/session-memory') | null = null;

async function loadModules() {
  if (!chatEngine) {
    console.log('[ChatService] Loading chat-engine module...');
    chatEngine = await import('../../src/lib/chat-engine');
    console.log('[ChatService] ✅ chat-engine loaded');
  }
  if (!sessionMemory) {
    console.log('[ChatService] Loading session-memory module...');
    sessionMemory = await import('../../src/lib/session-memory');
    console.log('[ChatService] ✅ session-memory loaded');
  }
  return { chatEngine, sessionMemory };
}

// ============================================
// Route Handlers
// ============================================

async function handleChat(req: IncomingMessage, res: ServerResponse) {
  try {
    const body = await parseBody(req);
    const { message, sessionId: rawSessionId, leadInfo } = JSON.parse(body);

    if (!message || typeof message !== 'string') {
      sendError(res, 400, 'Message is required');
      return;
    }

    if (message.length > 1000) {
      sendError(res, 400, 'Message too long (max 1000 characters)');
      return;
    }

    const { chatEngine: ce, sessionMemory: sm } = await loadModules();

    // Validate or create session ID
    const sessionId = rawSessionId
      ? sm!.validateSessionId(rawSessionId)
      : sm!.createSessionId();

    // Ensure session exists
    const sessionMetadata: Record<string, unknown> = {};
    if (leadInfo) {
      sessionMetadata.leadName = leadInfo.fullName;
      sessionMetadata.leadEmail = leadInfo.email;
      sessionMetadata.leadPhone = leadInfo.phone;
      sessionMetadata.company = leadInfo.company;
      sessionMetadata.inquiryType = leadInfo.inquiryType;
    }
    await sm!.ensureSession(sessionId, Object.keys(sessionMetadata).length > 0 ? sessionMetadata : undefined);

    // Get conversation history
    const history = await sm!.getHistory(sessionId);

    // Handle the chat message through the engine with 30s timeout
    const result = await Promise.race([
      ce!.handleChat(message, history),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Chat engine timeout after 30s')), 30000)
      ),
    ]);

    // Save exchange to session memory
    await sm!.saveExchange(sessionId, message, result.answer, {
      intent: result.intent,
      product: result.product || undefined,
      url: result.url || undefined,
      usedPinecone: result.usedPinecone,
      usedTavily: result.usedTavily,
    });

    sendJSON(res, 200, {
      success: true,
      response: result.answer,
      intent: result.intent,
      product: result.product || null,
      url: result.url || null,
      sources: result.sources || [],
      usedPinecone: result.usedPinecone || false,
      usedTavily: result.usedTavily || false,
      sessionId,
    });
  } catch (error: unknown) {
    console.error('[ChatService] Chat error:', error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    sendJSON(res, 500, {
      error: 'Failed to process your message. Please try again.',
      details: msg,
    });
  }
}

async function handleTalkToHuman(req: IncomingMessage, res: ServerResponse) {
  try {
    const body = await parseBody(req);
    const { sessionId: rawSessionId, notes, leadInfo } = JSON.parse(body);

    if (!rawSessionId) {
      sendError(res, 400, 'Session ID is required');
      return;
    }

    const { sessionMemory: sm } = await loadModules();
    const sessionId = sm!.validateSessionId(rawSessionId);

    console.log(`[ChatService] Escalation requested for session: ${sessionId}`);
    console.log(`[ChatService] Lead: ${leadInfo?.fullName || 'Unknown'} (${leadInfo?.email || 'no email'})`);
    console.log(`[ChatService] Notes: ${notes || 'None'}`);

    await sm!.saveExchange(
      sessionId,
      '[User requested to talk to a human]',
      `Escalation processed. A representative will contact ${leadInfo?.phone || 'the user'} shortly.`,
      { intent: 'escalation', usedPinecone: false, usedTavily: false }
    );

    sendJSON(res, 200, {
      success: true,
      message: 'Escalation request received. A representative will be in touch shortly.',
    });
  } catch (error: unknown) {
    console.error('[ChatService] Talk-to-human error:', error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    sendJSON(res, 500, { error: 'Failed to process escalation. Please try again.' });
  }
}

function handleHealth(req: IncomingMessage, res: ServerResponse) {
  const { sessionMemory: sm } = loadModules().then ? { sessionMemory: null } : { sessionMemory: sessionMemory };
  const status = sm ? sm.getMemoryStatus() : { zepAvailable: false, inMemorySessions: 0, storage: 'memory' };
  sendJSON(res, 200, {
    status: 'healthy',
    service: 'Chat Engine Mini-Service',
    version: '1.0.0',
    port: PORT,
    memory: status,
  });
}

// ============================================
// HTTP Server
// ============================================

const server = createServer(async (req, res) => {
  const url = req.url || '/';
  const method = req.method || 'GET';

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  try {
    // Route matching
    if (url === '/chat' && method === 'POST') {
      await handleChat(req, res);
    } else if (url === '/talk-to-human' && method === 'POST') {
      await handleTalkToHuman(req, res);
    } else if (url === '/health' && method === 'GET') {
      handleHealth(req, res);
    } else {
      sendError(res, 404, 'Not found');
    }
  } catch (error) {
    console.error('[ChatService] Unhandled error:', error);
    sendError(res, 500, 'Internal server error');
  }
});

server.listen(PORT, () => {
  console.log(`[ChatService] 🚀 Chat Engine Mini-Service running on port ${PORT}`);
  console.log(`[ChatService] Endpoints: POST /chat, POST /talk-to-human, GET /health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[ChatService] Shutting down...');
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('[ChatService] Shutting down...');
  server.close(() => process.exit(0));
});

// Prevent unhandled rejections from crashing
process.on('unhandledRejection', (reason) => {
  console.error('[ChatService] Unhandled rejection:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[ChatService] Uncaught exception:', error);
});
