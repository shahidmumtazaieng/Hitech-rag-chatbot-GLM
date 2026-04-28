/**
 * Hitech Steel Industries - Lead Service (PostgreSQL/Neon)
 * Lead creation, conversation tracking, and WhatsApp notifications
 * Replaces MongoDB with PostgreSQL for better session persistence
 */

const postgresService = require('./postgres-service');
const axios = require('axios');

// ============================================
// Configuration
// ============================================

// WhatsApp Business API (optional)
const WHATSAPP_API_URL = process.env.WHATSAPP_API_URL;
const WHATSAPP_API_TOKEN = process.env.WHATSAPP_API_TOKEN;
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

// ============================================
// Database Connection
// ============================================

let isConnected = false;

async function connectToDatabase() {
  if (isConnected) {
    return true;
  }

  try {
    const success = await postgresService.testConnection();
    if (success) {
      // Initialize schema if needed
      await postgresService.initializeDatabase();
      isConnected = true;
      console.log('✅ PostgreSQL database connected and ready');
      return true;
    }
    return false;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}

// ============================================
// Lead Operations
// ============================================

/**
 * Create a new lead
 */
async function createLead(leadData) {
  try {
    const lead = await postgresService.createLead({
      session_id: leadData.sessionId,
      full_name: leadData.fullName,
      email: leadData.email,
      phone: leadData.phone,
      company: leadData.company || null,
      inquiry_type: leadData.inquiryType || 'General Inquiry',
      source: 'chat_widget',
      status: 'new'
    });

    console.log(`✅ Created lead in PostgreSQL: ${lead.id}`);
    return { id: lead.id, ...lead };
  } catch (error) {
    console.error('❌ Error creating lead:', error.message);
    throw error;
  }
}

/**
 * Find lead by session ID
 */
async function findLeadBySessionId(sessionId) {
  try {
    return await postgresService.findLeadBySessionId(sessionId);
  } catch (error) {
    console.error('❌ Error finding lead:', error.message);
    return null;
  }
}

/**
 * Find lead by email or phone
 */
async function findLeadByContact(email, phone) {
  try {
    return await postgresService.findLeadByContact(email, phone);
  } catch (error) {
    console.error('❌ Error finding lead by contact:', error.message);
    // Return null instead of throwing to allow lead creation to proceed
    return null;
  }
}

// ============================================
// Conversation Operations
// ============================================

/**
 * Create a new conversation session
 */
async function createConversationSession(sessionId, leadId = null) {
  try {
    const conversation = await postgresService.createConversationSession(sessionId, leadId);
    console.log(`✅ Created conversation session: ${sessionId}`);
    return conversation;
  } catch (error) {
    console.error('❌ Error creating conversation:', error.message);
    throw error;
  }
}

/**
 * Get conversation by session ID
 */
async function getConversationBySession(sessionId) {
  try {
    return await postgresService.getConversationBySession(sessionId);
  } catch (error) {
    console.error('❌ Error getting conversation:', error.message);
    return null;
  }
}

/**
 * Append a message to the conversation
 */
async function appendConversationMessage(sessionId, conversationId, role, content, sources = null, metadata = null) {
  try {
    const message = await postgresService.appendConversationMessage(
      sessionId,
      conversationId,
      role,
      content,
      sources,
      metadata
    );
    return message;
  } catch (error) {
    console.error('❌ Error appending message:', error.message);
    throw error;
  }
}

/**
 * Mark conversation as escalated
 */
async function markConversationEscalated(sessionId, notes = null) {
  try {
    const conversation = await postgresService.markConversationEscalated(sessionId, notes);
    console.log(`✅ Marked conversation as escalated: ${sessionId}`);
    return conversation;
  } catch (error) {
    console.error('❌ Error marking escalation:', error.message);
    throw error;
  }
}

/**
 * Update lead with conversation reference
 */
async function updateLeadWithConversation(sessionId, leadId) {
  try {
    return await postgresService.updateLeadWithConversation(sessionId, leadId);
  } catch (error) {
    console.error('❌ Error updating lead with conversation:', error.message);
    throw error;
  }
}

/**
 * Get conversation with recent messages
 */
async function getConversationWithMessages(sessionId, limit = 20) {
  try {
    return await postgresService.getConversationWithMessages(sessionId, limit);
  } catch (error) {
    console.error('❌ Error getting conversation with messages:', error.message);
    return null;
  }
}

/**
 * Get message history for session
 */
async function getMessageHistory(sessionId, limit = 20) {
  try {
    return await postgresService.getMessageHistory(sessionId, limit);
  } catch (error) {
    console.error('❌ Error getting message history:', error.message);
    return [];
  }
}

// ============================================
// WhatsApp Notifications (Optional)
// ============================================

async function sendToWhatsApp(phoneNumber, message) {
  if (!WHATSAPP_API_URL || !WHATSAPP_API_TOKEN) {
    console.log('⚠️ WhatsApp not configured, skipping notification');
    return false;
  }

  try {
    const response = await axios.post(
      `${WHATSAPP_API_URL}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'text',
        text: { body: message }
      },
      {
        headers: {
          'Authorization': `Bearer ${WHATSAPP_API_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('✅ WhatsApp message sent');
    return true;
  } catch (error) {
    console.error('❌ WhatsApp send failed:', error.response?.data || error.message);
    return false;
  }
}

async function notifySalesTeam(leadData, conversationData = null) {
  if (!WHATSAPP_API_URL || !WHATSAPP_API_TOKEN) {
    return false;
  }

  const salesPhone = process.env.SALES_WHATSAPP_PHONE;
  if (!salesPhone) {
    console.log('⚠️ Sales WhatsApp number not configured');
    return false;
  }

  const message = `🔔 *New Lead from Hitech Chatbot*

👤 *Name:* ${leadData.fullName}
📧 *Email:* ${leadData.email}
📱 *Phone:* ${leadData.phone}
🏢 *Company:* ${leadData.company || 'N/A'}
📋 *Inquiry:* ${leadData.inquiryType || 'General'}

${conversationData ? `💬 *Messages:* ${conversationData.messageCount || 0}` : ''}

⏰ *Time:* ${new Date().toLocaleString()}`;

  return await sendToWhatsApp(salesPhone, message);
}

// ============================================
// Analytics & Statistics
// ============================================

async function getLeadsCount(status = null) {
  try {
    return await postgresService.getLeadsCount(status);
  } catch (error) {
    console.error('❌ Error getting leads count:', error.message);
    return 0;
  }
}

async function getActiveConversations() {
  try {
    return await postgresService.getActiveConversations();
  } catch (error) {
    console.error('❌ Error getting active conversations:', error.message);
    return [];
  }
}

async function getEscalatedConversations() {
  try {
    return await postgresService.getEscalatedConversations();
  } catch (error) {
    console.error('❌ Error getting escalated conversations:', error.message);
    return [];
  }
}

// ============================================
// Initialize
// ============================================

// Auto-connect on module load
connectToDatabase().catch(err => {
  console.error('Failed to connect to database on startup:', err.message);
});

module.exports = {
  connectToDatabase,
  createLead,
  findLeadBySessionId,
  findLeadByContact,
  createConversationSession,
  getConversationBySession,
  appendConversationMessage,
  markConversationEscalated,
  updateLeadWithConversation,
  getConversationWithMessages,
  getMessageHistory,
  sendToWhatsApp,
  notifySalesTeam,
  getLeadsCount,
  getActiveConversations,
  getEscalatedConversations,
};
