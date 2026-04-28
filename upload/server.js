/**
 * Hitech Steel Industries - RAG Chatbot Server
 * - Stores leads & session metadata in PostgreSQL (Neon)
 * - Message history is handled entirely by Zep (via Python service)
 * - No duplicate message storage
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const path = require('path');
const multer = require('multer');
const fs = require('fs').promises;

const { createLangGraphAgent } = require('./langgraph-agent');
const { ingestDocument, searchSimilar } = require('./pinecone-store');
const {
  createLead,
  createConversationSession,
  markConversationEscalated,
  getConversationBySession,
  updateLeadWithConversation,
  sendToWhatsApp,
  notifySalesTeam,
  findLeadByContact,
  connectToDatabase
} = require('./lead-service-postgres');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// CORS — must be FIRST
// ============================================
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: false,
  optionsSuccessStatus: 204
}));

// ============================================
// Security & Body Parsing
// ============================================
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdir(uploadsDir, { recursive: true }).catch(console.error);

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + '-' + file.originalname);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['.pdf', '.txt', '.docx', '.doc'];
    if (ok.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error('Only PDF, TXT, DOCX allowed'));
  }
});

// Rate limiting – use sessionId or IP (IPv6‑safe)
const chatLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: async (req) => {
    if (req.body?.sessionId) return req.body.sessionId;
    return await ipKeyGenerator(req);
  },
  message: { error: 'Too many requests. Try again shortly.' }
});

// In-memory stores (fallback if DB is down)
const sessionStore = new Map();
const agentStore = new Map();
const SESSION_TTL_MS = parseInt(process.env.SESSION_TTL_MS) || 30 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [sessionId, session] of sessionStore.entries()) {
    if (!session.lastActivity || now - new Date(session.lastActivity).getTime() > SESSION_TTL_MS) {
      console.log(`🗑️ Cleaning up stale session: ${sessionId}`);
      sessionStore.delete(sessionId);
      agentStore.delete(sessionId);
    }
  }
}, parseInt(process.env.SESSION_CLEANUP_INTERVAL_MS) || 5 * 60 * 1000);

// ============================================
// Phone Validation
// ============================================
function validatePhone(phone) {
  if (!phone) return false;
  const cleaned = phone.replace(/[\s\-().+]/g, '');
  return /^\d{7,15}$/.test(cleaned);
}

function normalizePhone(phone) {
  const cleaned = phone.replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('0') && !cleaned.startsWith('00')) {
    return '+966' + cleaned.slice(1);
  }
  if (!cleaned.startsWith('+')) return '+' + cleaned;
  return cleaned;
}

function getOrCreateAgent(sessionId, leadInfo) {
  if (!agentStore.has(sessionId)) {
    agentStore.set(sessionId, createLangGraphAgent(sessionId, leadInfo));
  }
  return agentStore.get(sessionId);
}

// ============================================
// Routes
// ============================================

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString(), version: '3.1.0' });
});

// ============================================
// POST /api/lead
// ============================================
app.post('/api/lead', async (req, res) => {
  try {
    console.log('[/api/lead] Body:', JSON.stringify(req.body));

    const { fullName, full_name, email, phone, company, inquiryType, inquiry_type } = req.body;
    const name = (fullName || full_name || '').trim();
    const inqType = inquiryType || inquiry_type || 'General';
    const errors = [];

    if (!name || name.length < 2) errors.push({ field: 'fullName', message: 'Full name required (min 2 characters)' });
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.push({ field: 'email', message: 'Valid email address required' });
    if (!validatePhone(phone)) errors.push({ field: 'phone', message: 'Valid phone number required (e.g. +966512345678 or 0512345678)' });

    if (errors.length > 0) {
      console.log('[/api/lead] Validation errors:', errors);
      return res.status(400).json({ success: false, errors });
    }

    const formattedPhone = normalizePhone(phone.trim());
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const leadData = {
      name: `${name} - Chatbot Inquiry`,
      fullName: name,
      email: email.trim().toLowerCase(),
      phone: formattedPhone,
      company: (company || '').trim(),
      inquiryType: inqType,
      description: `Inquiry Type: ${inqType}\nSource: Website Chatbot`,
      source: 'Website Chatbot',
      status: 'new',
      priority: 'medium',
      sessionId: sessionId,
    };

    let leadId = null;
    try {
      const existing = await findLeadByContact(leadData.email, formattedPhone);
      if (existing) {
        leadId = existing.id || existing._id?.toString();
        console.log(`[/api/lead] Found existing lead: ${leadId}`);
      } else {
        const newLead = await createLead(leadData);
        leadId = newLead.id || newLead;
        console.log(`[/api/lead] Created new lead: ${leadId}`);
      }
    } catch (dbErr) {
      console.error('[/api/lead] DB error (non-fatal):', dbErr.message);
      try {
        const newLead = await createLead(leadData);
        leadId = newLead.id || newLead;
      } catch (createErr) {
        console.error('[/api/lead] Lead creation also failed:', createErr.message);
      }
    }

    const leadInfo = {
      fullName: name,
      email: leadData.email,
      phone: formattedPhone,
      company: leadData.company,
      inquiryType: inqType,
      leadId,
    };

    sessionStore.set(sessionId, {
      sessionId,
      leadInfo,
      conversationHistory: [],          // only used for in‑memory session; real history in Zep
      createdAt: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
    });

    if (leadId) {
      try {
        await createConversationSession(sessionId, leadId);
        if (process.env.SALES_TEAM_WHATSAPP) {
          await notifySalesTeam(leadInfo);
        }
      } catch (convErr) {
        console.error('[/api/lead] Conversation session creation failed:', convErr.message);
      }
    }

    res.status(200).json({ success: true, sessionId, leadId, message: 'Session started' });
  } catch (err) {
    console.error('[/api/lead] Unexpected error:', err);
    res.status(500).json({ success: false, error: 'Server error', details: process.env.NODE_ENV !== 'production' ? err.message : undefined });
  }
});

// ============================================
// POST /api/chat — streaming SSE (no DB message saving)
// ============================================
app.post('/api/chat', chatLimiter, async (req, res) => {
  try {
    const { sessionId, message } = req.body;
    if (!sessionId || !message) {
      return res.status(400).json({ error: 'sessionId and message are required' });
    }

    let session = sessionStore.get(sessionId);
    if (!session) {
      // Try to recover session from DB (only leads + conversation metadata)
      const dbConversation = await getConversationBySession(sessionId);
      if (dbConversation && dbConversation.lead_id) {
        const leadInfo = {
          fullName: dbConversation.lead_full_name || 'Customer',
          email: dbConversation.lead_email || '',
          phone: dbConversation.lead_phone || '',
          leadId: dbConversation.lead_id,
        };
        session = {
          sessionId,
          leadInfo,
          conversationHistory: [],
          createdAt: dbConversation.created_at,
          lastActivity: new Date().toISOString(),
        };
        sessionStore.set(sessionId, session);
        console.log(`♻️ Recovered session ${sessionId} from database`);
      } else {
        return res.status(404).json({ error: 'Session not found. Please fill in the form first.' });
      }
    }

    session.lastActivity = new Date().toISOString();
    const agent = getOrCreateAgent(sessionId, session.leadInfo);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    try {
      const result = await agent.invoke({
        input: message,
        chat_history: session.conversationHistory,
      });

      const response = result.output || result.response || 'I could not generate a response. Please try again.';
      const chunks = response.match(/.{1,25}/g) || [response];

      for (let i = 0; i < chunks.length; i++) {
        res.write(`data: ${JSON.stringify({ chunk: chunks[i], done: false, index: i })}\n\n`);
        await new Promise(r => setTimeout(r, 12));
      }

      // Update in‑memory history (for agent context in this session)
      session.conversationHistory.push(
        { role: 'human', content: message },
        { role: 'ai', content: response }
      );

      // Trim memory history
      const maxHistory = parseInt(process.env.MAX_CONVERSATION_HISTORY) || 20;
      if (session.conversationHistory.length > maxHistory * 2) {
        session.conversationHistory = session.conversationHistory.slice(-maxHistory * 2);
      }

      // Do NOT save messages to PostgreSQL – Zep already stores them via pythonSaveMemory
      res.write(`data: ${JSON.stringify({ done: true, fullResponse: response })}\n\n`);
      res.end();
    } catch (agentErr) {
      console.error('[/api/chat] Agent error:', agentErr);
      res.write(`data: ${JSON.stringify({ error: 'Failed to generate response', done: true })}\n\n`);
      res.end();
    }
  } catch (err) {
    console.error('[/api/chat]', err);
    if (!res.headersSent) res.status(500).json({ error: 'Server error' });
  }
});

// ============================================
// POST /api/chat/sync — non-streaming fallback (no DB message saving)
// ============================================
app.post('/api/chat/sync', chatLimiter, async (req, res) => {
  try {
    const { sessionId, message } = req.body;
    if (!sessionId || !message) return res.status(400).json({ error: 'sessionId and message required' });

    let session = sessionStore.get(sessionId);
    if (!session) {
      const dbConversation = await getConversationBySession(sessionId);
      if (dbConversation && dbConversation.lead_id) {
        const leadInfo = {
          fullName: dbConversation.lead_full_name || 'Customer',
          email: dbConversation.lead_email || '',
          phone: dbConversation.lead_phone || '',
          leadId: dbConversation.lead_id,
        };
        session = {
          sessionId,
          leadInfo,
          conversationHistory: [],
          createdAt: dbConversation.created_at,
          lastActivity: new Date().toISOString(),
        };
        sessionStore.set(sessionId, session);
        console.log(`♻️ Recovered session ${sessionId} from database (sync)`);
      } else {
        return res.status(404).json({ error: 'Session not found' });
      }
    }

    session.lastActivity = new Date().toISOString();
    const agent = getOrCreateAgent(sessionId, session.leadInfo);
    const result = await agent.invoke({ input: message, chat_history: session.conversationHistory });
    const response = result.output || 'No response generated.';

    session.conversationHistory.push({ role: 'human', content: message }, { role: 'ai', content: response });

    // No PostgreSQL message storage

    res.json({ success: true, response, sessionId });
  } catch (err) {
    console.error('[/api/chat/sync]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ============================================
// Other routes (ingest, talk-to-human, search, etc.) – unchanged
// ============================================

app.post('/api/ingest', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const { source = 'upload', metadata = '{}' } = req.body;
    const filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    let content = '';
    if (fileExt === '.pdf') {
      const pdfParse = require('pdf-parse');
      content = (await pdfParse(await fs.readFile(filePath))).text;
    } else if (fileExt === '.txt') {
      content = await fs.readFile(filePath, 'utf-8');
    } else if (['.docx', '.doc'].includes(fileExt)) {
      content = (await require('mammoth').extractRawText({ path: filePath })).value;
    }
    if (!content.trim()) {
      await fs.unlink(filePath).catch(() => {});
      return res.status(400).json({ error: 'Could not extract content from file' });
    }
    let parsedMetadata = {};
    try { parsedMetadata = JSON.parse(metadata); } catch (_) {}
    parsedMetadata.source = source;
    parsedMetadata.filename = req.file.originalname;
    parsedMetadata.uploadedAt = new Date().toISOString();
    const chunkCount = await ingestDocument(content, parsedMetadata);
    await fs.unlink(filePath).catch(() => {});
    res.json({ success: true, message: `Ingested ${chunkCount} chunks`, chunks: chunkCount, filename: req.file.originalname });
  } catch (err) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    console.error('[/api/ingest]', err);
    res.status(500).json({ error: 'Ingestion failed', details: process.env.NODE_ENV !== 'production' ? err.message : undefined });
  }
});

app.post('/api/ingest/text', async (req, res) => {
  try {
    const { content, metadata = {} } = req.body;
    if (!content) return res.status(400).json({ error: 'Content required' });
    const chunkCount = await ingestDocument(content, { ...metadata, ingestedAt: new Date().toISOString() });
    res.json({ success: true, chunks: chunkCount });
  } catch (err) {
    res.status(500).json({ error: 'Ingestion failed' });
  }
});

app.post('/api/talk-to-human', async (req, res) => {
  try {
    const { sessionId, notes = '' } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId required' });
    const session = sessionStore.get(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    const conversationText = session.conversationHistory.map(m => `${m.role === 'human' ? 'Customer' : 'Bot'}: ${m.content}`).join('\n\n');
    if (session.leadInfo.leadId) {
      try {
        await markConversationEscalated(sessionId, notes);
        await updateLeadWithConversation(session.leadInfo.leadId, conversationText, notes, 'Requested Human');
      } catch (e) { console.error('DB update failed:', e.message); }
    }
    try { await notifySalesTeam(session.leadInfo); } catch (e) { console.error('Notification error:', e.message); }
    try {
      await sendToWhatsApp({
        phone: session.leadInfo.phone,
        name: session.leadInfo.fullName,
        message: `🔔 Human requested\nName: ${session.leadInfo.fullName}\nPhone: ${session.leadInfo.phone}\nEmail: ${session.leadInfo.email}\nNotes: ${notes || 'Customer wants to speak with a person'}`,
      });
    } catch (e) {}
    session.escalated = true;
    session.escalatedAt = new Date().toISOString();
    res.json({ success: true, message: 'Forwarded to human agent', sessionId });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/conversation/:sessionId', async (req, res) => {
  const sessionId = req.params.sessionId;
  const session = sessionStore.get(sessionId);
  if (session) {
    return res.json({
      sessionId: session.sessionId,
      leadInfo: session.leadInfo,
      conversationHistory: session.conversationHistory,
      createdAt: session.createdAt,
      lastActivity: session.lastActivity,
      escalated: session.escalated || false,
    });
  }
  try {
    const conversation = await getConversationBySession(sessionId);
    if (!conversation) return res.status(404).json({ error: 'Session not found' });
    res.json({
      sessionId,
      leadInfo: {
        fullName: conversation.lead_full_name,
        email: conversation.lead_email,
        phone: conversation.lead_phone,
      },
      conversationHistory: [],   // messages not stored in PostgreSQL
      createdAt: conversation.created_at,
      lastActivity: conversation.updated_at,
      escalated: conversation.is_escalated || false,
    });
  } catch (err) {
    console.error('[/api/conversation] Error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/search', async (req, res) => {
  try {
    const { query, topK = 5 } = req.body;
    if (!query) return res.status(400).json({ error: 'query required' });
    const results = await searchSimilar(query, topK);
    res.json({ success: true, query, results });
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// ============================================
// Error Middleware & 404
// ============================================
app.use((err, req, res, next) => {
  console.error('Unhandled:', err);
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large (max 50MB)' });
  }
  res.status(500).json({ error: err.message || 'Server error' });
});
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// ============================================
// Start Server
// ============================================
if (!process.env.VERCEL) {
  const server = app.listen(PORT, async () => {
    console.log(`\n🚀 Hitech Chatbot running on http://localhost:${PORT}\n`);
    try {
      const dbConnected = await connectToDatabase();
      if (dbConnected) console.log('✅ PostgreSQL database ready - lead & session persistence enabled (messages stored in Zep)');
      else console.log('⚠️  PostgreSQL not available - using in-memory storage');
    } catch (err) {
      console.log('⚠️  Database connection failed - using in-memory storage:', err.message);
    }
  });

  process.on('SIGTERM', () => {
    console.log('SIGTERM received, closing server...');
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
}

module.exports = app;