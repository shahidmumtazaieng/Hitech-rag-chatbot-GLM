/**
 * Hitech Steel Industries - PostgreSQL Database Service (Neon)
 * Handles leads, conversations, and messages persistence
 */

const { Pool } = require('pg');

// Database connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('neon.tech') ? {
    rejectUnauthorized: false // Neon requires SSL
  } : undefined, // Use default SSL for non-Neon databases
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 10000, // Increased from 2s to 10s for Neon
  query_timeout: 15000, // 15 second query timeout
  statement_timeout: 15000, // 15 second statement timeout
});

// Test connection on startup
pool.on('connect', () => {
  console.log('✅ PostgreSQL connected');
});

pool.on('error', (err) => {
  console.error('❌ PostgreSQL error:', err.message);
});

// ============================================
// LEADS OPERATIONS
// ============================================

/**
 * Create a new lead
 */
async function createLead(leadData) {
  const {
    session_id,
    full_name,
    email,
    phone,
    company = null,
    inquiry_type = 'General Inquiry',
    source = 'chat_widget',
    status = 'new'
  } = leadData;

  const query = `
    INSERT INTO leads (session_id, full_name, email, phone, company, inquiry_type, source, status)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id, session_id, full_name, email, phone, company, inquiry_type, created_at
  `;

  const values = [session_id, full_name, email, phone, company, inquiry_type, source, status];

  try {
    const result = await pool.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Error creating lead:', error);
    throw error;
  }
}

/**
 * Find lead by session ID
 */
async function findLeadBySessionId(sessionId) {
  const query = `
    SELECT * FROM leads WHERE session_id = $1
  `;

  try {
    const result = await pool.query(query, [sessionId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Error finding lead by session:', error);
    throw error;
  }
}

/**
 * Find lead by email or phone
 */
async function findLeadByContact(email, phone) {
  const query = `
    SELECT * FROM leads WHERE email = $1 OR phone = $2 LIMIT 1
  `;

  try {
    const result = await pool.query(query, [email, phone]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Error finding lead by contact:', error);
    throw error;
  }
}

// ============================================
// CONVERSATIONS OPERATIONS
// ============================================

/**
 * Create a new conversation session
 */
async function createConversationSession(sessionId, leadId) {
  const query = `
    INSERT INTO conversations (session_id, lead_id)
    VALUES ($1, $2)
    RETURNING id, session_id, lead_id, created_at
  `;

  try {
    const result = await pool.query(query, [sessionId, leadId]);
    return result.rows[0];
  } catch (error) {
    console.error('Error creating conversation:', error);
    throw error;
  }
}

/**
 * Get conversation by session ID
 */
async function getConversationBySession(sessionId) {
  const query = `
    SELECT * FROM conversations WHERE session_id = $1
  `;

  try {
    const result = await pool.query(query, [sessionId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Error getting conversation:', error);
    throw error;
  }
}

/**
 * Mark conversation as escalated
 */
async function markConversationEscalated(sessionId, notes = null) {
  const query = `
    UPDATE conversations
    SET is_escalated = TRUE,
        escalation_notes = $2,
        escalation_time = CURRENT_TIMESTAMP
    WHERE session_id = $1
    RETURNING *
  `;

  try {
    const result = await pool.query(query, [sessionId, notes]);
    return result.rows[0];
  } catch (error) {
    console.error('Error marking escalation:', error);
    throw error;
  }
}

/**
 * Update conversation with lead reference
 */
async function updateLeadWithConversation(sessionId, leadId) {
  const query = `
    UPDATE conversations
    SET lead_id = $2
    WHERE session_id = $1
    RETURNING *
  `;

  try {
    const result = await pool.query(query, [sessionId, leadId]);
    return result.rows[0];
  } catch (error) {
    console.error('Error updating conversation:', error);
    throw error;
  }
}

// ============================================
// MESSAGES OPERATIONS
// ============================================

/**
 * Append a message to the conversation
 */
async function appendConversationMessage(sessionId, conversationId, role, content, sources = null, metadata = null) {
  const query = `
    INSERT INTO messages (session_id, conversation_id, role, content, sources, metadata)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING id, session_id, role, content, created_at
  `;

  const sourcesJson = sources ? JSON.stringify(sources) : null;
  const metadataJson = metadata ? JSON.stringify(metadata) : null;

  try {
    const result = await pool.query(query, [sessionId, conversationId, role, content, sourcesJson, metadataJson]);
    return result.rows[0];
  } catch (error) {
    console.error('Error appending message:', error);
    throw error;
  }
}

/**
 * Get conversation with recent messages
 */
async function getConversationWithMessages(sessionId, limit = 20) {
  const query = `
    SELECT * FROM get_conversation_with_messages($1, $2)
  `;

  try {
    const result = await pool.query(query, [sessionId, limit]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Error getting conversation with messages:', error);
    throw error;
  }
}

/**
 * Get message history for a session
 */
async function getMessageHistory(sessionId, limit = 20) {
  const query = `
    SELECT role, content, sources, created_at
    FROM messages
    WHERE session_id = $1
    ORDER BY created_at DESC
    LIMIT $2
  `;

  try {
    const result = await pool.query(query, [sessionId, limit]);
    // Reverse to get chronological order
    return result.rows.reverse();
  } catch (error) {
    console.error('Error getting message history:', error);
    throw error;
  }
}

// ============================================
// STATISTICS & ANALYTICS
// ============================================

/**
 * Get total leads count
 */
async function getLeadsCount(status = null) {
  let query = 'SELECT COUNT(*) FROM leads';
  const params = [];

  if (status) {
    query += ' WHERE status = $1';
    params.push(status);
  }

  try {
    const result = await pool.query(query, params);
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('Error getting leads count:', error);
    throw error;
  }
}

/**
 * Get active conversations (last 24 hours)
 */
async function getActiveConversations() {
  const query = `
    SELECT * FROM active_conversations
  `;

  try {
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    console.error('Error getting active conversations:', error);
    throw error;
  }
}

/**
 * Get escalated conversations
 */
async function getEscalatedConversations() {
  const query = `
    SELECT * FROM escalated_conversations
  `;

  try {
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    console.error('Error getting escalated conversations:', error);
    throw error;
  }
}

// ============================================
// DATABASE INITIALIZATION
// ============================================

/**
 * Initialize database schema
 */
async function initializeDatabase() {
  const schemaSQL = `
    -- Enable UUID extension
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    -- Leads table
    CREATE TABLE IF NOT EXISTS leads (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      session_id VARCHAR(255) UNIQUE NOT NULL,
      full_name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      company VARCHAR(100),
      inquiry_type VARCHAR(50),
      source VARCHAR(50) DEFAULT 'chat_widget',
      status VARCHAR(50) DEFAULT 'new',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Conversations table
    CREATE TABLE IF NOT EXISTS conversations (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      session_id VARCHAR(255) UNIQUE NOT NULL REFERENCES leads(session_id) ON DELETE CASCADE,
      lead_id UUID REFERENCES leads(id) ON DELETE CASCADE,
      is_escalated BOOLEAN DEFAULT FALSE,
      escalation_notes TEXT,
      escalation_time TIMESTAMP WITH TIME ZONE,
      last_message_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      message_count INTEGER DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Messages table
    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      session_id VARCHAR(255) NOT NULL REFERENCES leads(session_id) ON DELETE CASCADE,
      conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
      role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      sources JSONB,
      metadata JSONB,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Create indexes
    CREATE INDEX IF NOT EXISTS idx_leads_session_id ON leads(session_id);
    CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
    CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
    CREATE INDEX IF NOT EXISTS idx_conversations_session_id ON conversations(session_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_is_escalated ON conversations(is_escalated);
    CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
    CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_messages_session_created ON messages(session_id, created_at);
  `;

  try {
    await pool.query(schemaSQL);
    console.log('✅ Database schema initialized');
    return true;
  } catch (error) {
    console.error('❌ Error initializing database:', error.message);
    return false;
  }
}

/**
 * Test database connection
 */
async function testConnection() {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('✅ PostgreSQL connection test successful:', result.rows[0].now);
    return true;
  } catch (error) {
    console.error('❌ PostgreSQL connection test failed:', error.message);
    return false;
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  pool,
  // Leads
  createLead,
  findLeadBySessionId,
  findLeadByContact,
  // Conversations
  createConversationSession,
  getConversationBySession,
  markConversationEscalated,
  updateLeadWithConversation,
  // Messages
  appendConversationMessage,
  getConversationWithMessages,
  getMessageHistory,
  // Analytics
  getLeadsCount,
  getActiveConversations,
  getEscalatedConversations,
  // Initialization
  initializeDatabase,
  testConnection,
};
