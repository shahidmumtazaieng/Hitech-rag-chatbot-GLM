/**
 * Hitech Steel Industries - LangGraph Agent with Python Helper Service (Search + Zep Memory)
 * - Local PRODUCT_URL_MAP provides verified source URLs for "more details" queries
 * - Fallback to Pinecone vector search only when no URL is mapped
 */

const { ChatGroq } = require('@langchain/groq');
const { StateGraph, END } = require('@langchain/langgraph');
const { HumanMessage, AIMessage, SystemMessage } = require('@langchain/core/messages');
const { searchSimilar } = require('./pinecone-store');
const axios = require('axios');

// ============================================
// 1. CONFIGURATION
// ============================================
const model = new ChatGroq({
  model: process.env.GROQ_MODEL || 'llama-3.1-70b-versatile',
  apiKey: process.env.GROQ_API_KEY,
  temperature: 0.0,
  maxTokens: 300,
});

// Python Helper Service URL
const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:8001';

// ============================================
// 2. HELPER FUNCTIONS
// ============================================
const LOCATION_MAP = {
  'riyad': 'Riyadh', 'riyadh city': 'Riyadh', 'riyadth': 'Riyadh',
  'dammam': 'Dammam', 'damam': 'Dammam', 'dammad': 'Dammam',
  'jeddah': 'Jeddah', 'jiddah': 'Jeddah', 'jeddah city': 'Jeddah'
};

function isGibberish(text) {
  if (!text || text.length < 3) return false;
  const cleaned = text.replace(/\s/g, '');
  const nonAlpha = cleaned.match(/[^a-zA-Z]/g) || [];
  const ratio = nonAlpha.length / cleaned.length;
  if (ratio > 0.7) return true;
  if (cleaned.length > 5 && !/[aeiou]/i.test(cleaned) && /[bcdfghjklmnpqrstvwxyz]{5,}/i.test(cleaned)) return true;
  return false;
}

function preprocessQuery(input) {
  if (!input || typeof input !== 'string') return { processed: input, isGibberish: false };
  const trimmed = input.trim();
  if (isGibberish(trimmed)) return { processed: '', isGibberish: true };
  let processed = trimmed.toLowerCase();
  for (const [typo, correct] of Object.entries(LOCATION_MAP)) {
    if (processed.includes(typo)) processed = processed.replace(new RegExp(typo, 'gi'), correct);
  }
  return { processed, isGibberish: false };
}

function formatDocuments(docs, includeSource = true) {
  if (!docs || !Array.isArray(docs) || docs.length === 0) return '';
  return docs.map((doc, i) => {
    let content = doc.pageContent || doc.content || doc.text || '';
    if (includeSource) {
      const source = doc.metadata?.source_url || doc.metadata?.source || '';
      if (source && source.startsWith('http')) {
        let cleanSource = source.replace(/[\]\)]+$/, '');
        content += `\n[Source: ${cleanSource}]`;
      }
    }
    return `[${i+1}] ${content}`;
  }).join('\n\n');
}

function formatChatHistory(history) {
  if (!history || !Array.isArray(history) || history.length === 0) return '';
  return history.map(msg => {
    const role = msg.role === 'human' ? 'Customer' : (msg.role === 'ai' || msg.role === 'assistant' ? 'Bot' : msg.role);
    return `${role}: ${msg.content}`;
  }).join('\n');
}

function stripSourceReferences(text) {
  return text
    .replace(/based on the (provided )?context/gi, '')
    .replace(/according to (the )?document/gi, '')
    .replace(/document \d+/gi, '')
    .replace(/from the (knowledge base|documents)/gi, '')
    .replace(/I'?d be happy to \w+ you\.?/gi, '')
    .replace(/I'm happy to help,?/gi, '')
    .replace(/^I'm happy to help\.?/gi, '')
    .replace(/based on your previous (questions?|conversation|context)/gi, '')
    .replace(/considering your (previous )?(question|request|inquiry)/gi, '')
    .trim();
}

function isValidHitechUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const allowedPatterns = [
    /https?:\/\/(www\.)?hitechfence\.com\//i,
    /https?:\/\/(www\.)?hitech\.sa\//i,
    /https?:\/\/(www\.)?hitechsteel\.com\//i
  ];
  return allowedPatterns.some(pattern => pattern.test(url));
}

function fixMalformedUrl(url) {
  if (!url || typeof url !== 'string') return url;
  const fixes = [
    [/https?:\/\/(www\.)?hitechfencecom(\/.*)?$/i, 'https://www.hitechfence.com$2'],
    [/https?:\/\/hitechfencecom(\/.*)?$/i, 'https://www.hitechfence.com$1'],
    [/https?:\/\/(www\.)?hitechsteelcom(\/.*)?$/i, 'https://www.hitechsteel.com$2'],
  ];
  for (const [pattern, replacement] of fixes) {
    if (pattern.test(url)) {
      const fixed = url.replace(pattern, replacement);
      console.log(`🔧 Fixed malformed URL: ${url} → ${fixed}`);
      return fixed;
    }
  }
  return url;
}

function extractCleanUrl(text) {
  if (!text) return null;
  const urlMatch = text.match(/https?:\/\/[^\s\])"']+/);
  if (!urlMatch) return null;
  let url = urlMatch[0];
  url = url.replace(/[.,;:!?]+$/, '');
  return isValidHitechUrl(url) ? url : null;
}

function isCostQuery(text) {
  const lower = text.toLowerCase();
  const costTerms = ['cost', 'price', 'pricing', 'how much', 'quote', 'quotation', 'expensive', 'cheap', 'budget'];
  return costTerms.some(term => lower.includes(term));
}

function isLastQuestionQuery(text) {
  const lower = text.toLowerCase();
  return lower.includes('last question') || lower.includes('previous question') || lower.includes('what did i ask');
}

function isMoreDetailsQuery(text) {
  const lower = text.toLowerCase();
  return lower.includes('more details') || lower.includes('tell me more') || lower.includes('more info') || lower === 'more details';
}

function isEstimationQuery(text) {
  const lower = text.toLowerCase();
  const strongEstimationPatterns = [
    /\d+\s*(meter|metre|m\b|foot|feet|ft|km|mile)/,
    /\d+\s*(length|height|width|depth|long|tall|wide)/,
    /(give me|need|want)\s+(estimation|recommendation|suggestion)/,
    /(recommend|suggest)\s+(me\s+)?(the\s+)?(best\s+)?(fence|product)/,
    /outside\s+(of\s+)?(my\s+)?(industry|home|house|farm|property)/,
    /for\s+(my\s+)?(industry|home|house|farm|property|warehouse)/
  ];
  if (strongEstimationPatterns.some(pattern => pattern.test(lower))) return true;
  const estimationTerms = ['recommend', 'suggest', 'how many', 'size', 'thickness', 'distance', 'embed', 'spacing', 'post', 'best fence', 'suitable'];
  return estimationTerms.some(term => lower.includes(term)) && !isCostQuery(text);
}

function isFarmQuery(text) {
  const lower = text.toLowerCase();
  return lower.includes('camel') || lower.includes('rabbit') || lower.includes('farm') || lower.includes('livestock') || lower.includes('animal');
}

function isWhyChooseUsQuery(text) {
  const lower = text.toLowerCase();
  return lower.includes('why choose') || lower.includes('why we chose') || lower.includes('why we should choose') ||
         (lower.includes('why') && lower.includes('choose') && lower.includes('you')) ||
         lower.includes('reason') && lower.includes('choose') ||
         lower.includes('what makes you different') || lower.includes('your advantages') || lower.includes('your benefits');
}

function isTopRatedQuery(text) {
  const lower = text.toLowerCase();
  if (isEstimationQuery(text)) return false;
  return lower.includes('top rated') || lower.includes('top products') ||
         (lower.includes('best') && lower.includes('products')) ||
         lower === 'what are your top products' || lower === 'show me your best products';
}

function isIdentityQuery(text) {
  const lower = text.toLowerCase();
  return lower.includes('who are you') || lower.includes('what are you') || lower.includes('who is this') || lower === 'who r u';
}

function isMathOffTopic(text) {
  const lower = text.toLowerCase();
  return lower.includes('2+2') || lower.includes('math') || lower.includes('equation') || lower.match(/\d+\s*[\+\-\*\/]\s*\d+/);
}

function isOfficeLocationQuery(text) {
  const lower = text.toLowerCase();
  return lower.includes('office location') || lower.includes('where is your office') || lower.includes('office address') || lower.includes('headquarters') || (lower.includes('located') && lower.includes('office'));
}

function isCEOQuery(text) {
  const lower = text.toLowerCase();
  return lower.includes('who is the ceo') || lower.includes('ceo of hitech') || (lower.includes('ceo') && !lower.includes('product'));
}

function isGreetingQuery(text) {
  const lower = text.toLowerCase().trim();
  const greetingPhrases = ['hello', 'hi', 'hey', 'how are you', 'how are you doing', 'good morning', 'good afternoon', 'good evening', 'what\'s up', 'howdy'];
  if (greetingPhrases.some(phrase => lower === phrase)) return true;
  if (lower.length < 40 && greetingPhrases.some(phrase => lower.includes(phrase))) return true;
  if (lower.includes('anyone here') || lower.includes('anyone available') || 
      lower.includes('is anyone there') || lower.includes('somebody help') ||
      lower.includes('can anyone help')) return true;
  return false;
}

function isYesNoQuery(text) {
  const lower = text.toLowerCase().trim();
  return lower === 'yes' || lower === 'no' || lower === 'yep' || lower === 'nope' || lower === 'yeah' || lower === 'nah';
}

function isWhatYouOfferQuery(text) {
  const lower = text.toLowerCase();
  return lower.includes('what do you offer') || lower.includes('what products do you have') || lower.includes('what services') || lower.includes('what you offer') || lower.includes('list your products');
}

function getLastUserQuestion(history) {
  if (!history || history.length === 0) return '';
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === 'human') return history[i].content;
  }
  return '';
}

function getLastMeaningfulTopic(history) {
  if (!history || history.length === 0) return '';
  const skipPatterns = [/^not\s*need$/i, /no\s*thanks/i, /^stop$/i, /^no$/i, /^don't\s*need/i, /^not\s*interested/i, /^cancel/i];
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === 'human') {
      const content = history[i].content.trim();
      if (!skipPatterns.some(pattern => pattern.test(content))) return content;
    }
  }
  return '';
}

function getBestSourceUrl(docs) {
  if (!docs || docs.length === 0) return null;
  for (const doc of docs) {
    let url = doc.metadata?.source_url || doc.metadata?.source;
    if (url && url.startsWith('http')) {
      url = url.replace(/[\]\)]+$/, '');
      url = fixMalformedUrl(url);
      if (isValidHitechUrl(url)) {
        console.log('✅ Valid source URL found:', url);
        return url;
      } else {
        console.log('❌ Invalid/hallucinated URL rejected:', url);
      }
    }
  }
  return null;
}

// ============================================
// Python Service Integration (search + memory)
// ============================================
async function pythonWebSearch(query) {
  try {
    try {
      const response = await axios.post(`${PYTHON_SERVICE_URL}/search`, {
        query: query,
        max_results: 3,
        search_depth: 'advanced'
      }, { timeout: 10000 });
      const data = response.data;
      let results = [];
      if (data.answer) results.push(data.answer);
      if (data.results) results.push(...data.results);
      return results.join(' ').substring(0, 1500);
    } catch (postError) {
      console.log('⚠️ POST search failed, trying GET...');
      const encodedQuery = encodeURIComponent(query);
      const response = await axios.get(`${PYTHON_SERVICE_URL}/search`, {
        params: { query: encodedQuery, max_results: 3, search_depth: 'advanced' },
        timeout: 10000
      });
      const data = response.data;
      let results = [];
      if (data.answer) results.push(data.answer);
      if (data.results) results.push(...data.results);
      return results.join(' ').substring(0, 1500);
    }
  } catch (error) {
    console.error('Python web search error:', error.message);
    return null;
  }
}

async function pythonSaveMemory(sessionId, input, output) {
  try {
    await axios.post(`${PYTHON_SERVICE_URL}/memory/save`, {
      session_id: sessionId,
      input: input,
      output: output
    }, { timeout: 5000 });
  } catch (err) {
    console.warn('Python memory save failed:', err.message);
  }
}

async function pythonRetrieveMemory(sessionId, query, topK = 5) {
  try {
    const response = await axios.post(`${PYTHON_SERVICE_URL}/memory/retrieve`, {
      session_id: sessionId,
      query: query,
      top_k: topK
    }, { timeout: 5000 });
    return response.data.messages || [];
  } catch (err) {
    console.warn('Python memory retrieve failed:', err.message);
    return [];
  }
}

// ============================================
// LOCAL PRODUCT URL MAP (replaces Neo4j)
// ============================================
const PRODUCT_URL_MAP = {
  "Chain Link Fence": "https://www.hitechfence.com/chain-link-fence-products",
  "Anti-Drone Fence": "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
  "Anti Climb Fence": "https://www.hitechfence.com/anti-climb-fence",
  "Welded Mesh Fence 3D50": "https://www.hitechfence.com/welded-mesh-fence-3d50",
  "Welded Mesh Fence 3D38": "https://www.hitechfence.com/welded-mesh-fence-3d38",
  "Welded Mesh Fence 3D Extra": "https://www.hitechfence.com/welded-mesh-fence-3d-extra",
  "Welded Mesh Fence 2D656": "https://www.hitechfence.com/welded-mesh-fence-2d656",
  "Welded Mesh Fence 2D868": "https://www.hitechfence.com/welded-mesh-fence-2d868",
  "Welded Mesh Fence 2D868 Plus": "https://www.hitechfence.com/welded-mesh-fence-2d868-plus",
  "Welded Mesh Secure 476": "https://www.hitechfence.com/welded-mesh-secure-476",
  "Welded Mesh Secure 476 Double": "https://www.hitechfence.com/welded-mesh-fence-secure-476-doubl",
  "Palisade Fencing": "https://www.hitechfence.com/palisade-fencing",
  "Ornamental Fence": "https://www.hitechfence.com/ornamental-fence",
  "Bow Top Fencing": "https://www.hitechfence.com/bow-top-fencing",
  "Spike Fence": "https://www.hitechfence.com/spike-fence",
  "Decorative Fence": "https://www.hitechfence.com/decorative-fence",
  "Temporary Fence": "https://www.hitechfence.com/temp-fence",
  "Heras Fencing": "https://www.hitechfence.com/heras-fencing",
  "Sliding Gates": "https://www.hitechfence.com/sliding-gates",
  "Crowd Barriers": "https://www.hitechfence.com/crowd-barriers",
  "Jersey Barriers": "https://www.hitechfence.com/jersey-barriers",
  "Guard Rails": "https://www.hitechfence.com/guard-rails",
  "Cable Tray System": "https://www.hitechfence.com/cable-tray-system",
  "BIS Metal Pipe Accessories": "https://www.hitechfence.com/metal-pipe-accessories-in-saudi-arabia",
  "Powder Coating Services": "https://www.hitechfence.com/powder-coating-services-in-saudi-arabia",
  "Laser Cutting Fabrication": "https://www.hitechfence.com/laser-cutting-fabrication",
  // Aliases
  "Chainlink Fence": "https://www.hitechfence.com/chain-link-fence-products",
  "Chainlink": "https://www.hitechfence.com/chain-link-fence-products",
  "Welded Mesh": "https://www.hitechfence.com/high-quality-welded-mesh-fence-solutions",
  "Weld Mesh": "https://www.hitechfence.com/high-quality-welded-mesh-fence-solutions"
};

// Extract product name and map to exact product name
function extractProductName(query, history = []) {
  const productKeywords = [
    { keyword: "chain link", name: "Chain Link Fence" },
    { keyword: "chainlink", name: "Chain Link Fence" },
    { keyword: "anti drone", name: "Anti-Drone Fence" },
    { keyword: "antidrone", name: "Anti-Drone Fence" },
    { keyword: "anti climb", name: "Anti Climb Fence" },
    { keyword: "anticlimb", name: "Anti Climb Fence" },
    { keyword: "welded mesh 3d50", name: "Welded Mesh Fence 3D50" },
    { keyword: "3d50", name: "Welded Mesh Fence 3D50" },
    { keyword: "welded mesh 3d38", name: "Welded Mesh Fence 3D38" },
    { keyword: "3d38", name: "Welded Mesh Fence 3D38" },
    { keyword: "welded mesh 3d extra", name: "Welded Mesh Fence 3D Extra" },
    { keyword: "3d extra", name: "Welded Mesh Fence 3D Extra" },
    { keyword: "welded mesh 2d656", name: "Welded Mesh Fence 2D656" },
    { keyword: "2d656", name: "Welded Mesh Fence 2D656" },
    { keyword: "welded mesh 2d868", name: "Welded Mesh Fence 2D868" },
    { keyword: "2d868", name: "Welded Mesh Fence 2D868" },
    { keyword: "welded mesh 2d868 plus", name: "Welded Mesh Fence 2D868 Plus" },
    { keyword: "secure 476", name: "Welded Mesh Secure 476" },
    { keyword: "secure476", name: "Welded Mesh Secure 476" },
    { keyword: "secure 476 double", name: "Welded Mesh Secure 476 Double" },
    { keyword: "palisade", name: "Palisade Fencing" },
    { keyword: "ornamental", name: "Ornamental Fence" },
    { keyword: "bow top", name: "Bow Top Fencing" },
    { keyword: "bowtop", name: "Bow Top Fencing" },
    { keyword: "spike fence", name: "Spike Fence" },
    { keyword: "decorative fence", name: "Decorative Fence" },
    { keyword: "temporary fence", name: "Temporary Fence" },
    { keyword: "heras", name: "Heras Fencing" },
    { keyword: "sliding gate", name: "Sliding Gates" },
    { keyword: "crowd barrier", name: "Crowd Barriers" },
    { keyword: "jersey barrier", name: "Jersey Barriers" },
    { keyword: "guard rail", name: "Guard Rails" },
    { keyword: "cable tray", name: "Cable Tray System" },
    { keyword: "bis", name: "BIS Metal Pipe Accessories" },
    { keyword: "powder coating", name: "Powder Coating Services" },
    { keyword: "laser cutting", name: "Laser Cutting Fabrication" }
  ];
  const lowerQuery = query.toLowerCase();
  for (const { keyword, name } of productKeywords) {
    if (lowerQuery.includes(keyword)) {
      return name;
    }
  }
  const meaningful = getLastMeaningfulTopic(history);
  if (meaningful) {
    const lowerMeaningful = meaningful.toLowerCase();
    for (const { keyword, name } of productKeywords) {
      if (lowerMeaningful.includes(keyword)) {
        return name;
      }
    }
  }
  return null;
}

// ============================================
// Top products & product list
// ============================================
const TOP_PRODUCTS = {
  'top rated': [
    { name: 'Chain Link Fence', url: 'https://www.hitechfence.com/chain-link-fence-products', description: 'Most popular and versatile' },
    { name: 'Welded Mesh Fence', url: 'https://www.hitechfence.com/high-quality-welded-mesh-fence-solutions', description: 'Strong, durable, anti-climb' },
    { name: 'Anti-Drone Fence', url: 'https://www.hitechfence.com/anti-drone-fence-saudi-arabia', description: 'Physical aerial defense (3m height)' },
    { name: 'Palisade Fencing', url: 'https://www.hitechfence.com/palisade-fencing', description: 'High-security anti-climb' },
    { name: 'Sliding Gates', url: 'https://www.hitechfence.com/sliding-gates', description: 'Space-efficient access control' }
  ]
};

const PRODUCT_LIST = `
- **Chain Link Fences** – Residential, commercial, industrial
- **Welded Mesh Fences** – 3D50, 3D38, 2D656, 2D868, Secure 476
- **High-Security Fences** – Palisade, anti-climb, anti-drone
- **Gates** – Sliding, swing, motorized, electric
- **Temporary Fencing** – Heras, crowd barriers, jersey barriers
- **Guard Rails** – Road safety barriers
- **Gabions** – Baskets, boxes, mattresses, retaining walls
- **UPVC Windows & Doors** – Residential and commercial
- **Barriers & Bollards** – Automatic, pedestrian, solar, hydraulic
- **Spin Galvanizing** – Small parts coating
- **Racks & Partitions** – Storage racks, office partitions
- **Smart Toilets** – Self-cleaning public restrooms
- **Cable Trays** – Perforated, ladder, wire mesh, trunking
- **Powder Coating Services** – Durable metal finishing
- **Laser Cutting Fabrication** – Precision custom cutting
`;

// ============================================
// AGENT STATE
// ============================================
const AGENT_STATE = {
  input: '',
  chat_history: [],
  documents: [],
  generation: '',
  needsClarification: false,
  relevanceScore: 0,
  leadInfo: null,
  error: null,
  isGibberish: false
};

// ============================================
// LANGGRAPH NODES (with local product URL map)
// ============================================

async function retrieveNode(state) {
  if (state.isGibberish) return { ...state, documents: [] };
  
  // ----- Fast paths (no retrieval) -----
  if (isGreetingQuery(state.input)) {
    return { ...state, documents: [], generation: "I'm doing great, thank you for asking! How can I help you with Hitech Steel Industries products today?", output: "I'm doing great, thank you for asking! How can I help you with Hitech Steel Industries products today?" };
  }
  if (isYesNoQuery(state.input)) {
    return { ...state, documents: [], generation: "Could you please tell me what specific information you're looking for? I'm here to help with our fencing, gates, and steel products.", output: "Could you please tell me what specific information you're looking for? I'm here to help with our fencing, gates, and steel products." };
  }
  if (isWhatYouOfferQuery(state.input)) {
    return { ...state, documents: [], generation: `Here's what we offer at Hitech Steel Industries:${PRODUCT_LIST}\nFor detailed specifications, please ask about any specific product.`, output: `Here's what we offer at Hitech Steel Industries:${PRODUCT_LIST}\nFor detailed specifications, please ask about any specific product.` };
  }
  if (isIdentityQuery(state.input)) {
    return { ...state, documents: [], generation: "I am the Hitech Steel Industries AI assistant. I can help you with fencing products, gates, gabions, UPVC windows, galvanizing, racks, partitions, and smart toilets.", output: "I am the Hitech Steel Industries AI assistant. I can help you with fencing products, gates, gabions, UPVC windows, galvanizing, racks, partitions, and smart toilets." };
  }
  if (isOfficeLocationQuery(state.input)) {
    return { ...state, documents: [], generation: "Our office is located in Riyadh, Saudi Arabia at Building no 3824, Nira Street, 2nd Industrial Area, Riyadh 14338. No branch in Dammam or Jeddah.", output: "Our office is located in Riyadh, Saudi Arabia at Building no 3824, Nira Street, 2nd Industrial Area, Riyadh 14338. No branch in Dammam or Jeddah." };
  }
  if (isCEOQuery(state.input)) {
    return { ...state, documents: [], generation: "The CEO of Hitech Steel Industries is Muhammad Javaid Iqbal.", output: "The CEO of Hitech Steel Industries is Muhammad Javaid Iqbal." };
  }
  if (isMathOffTopic(state.input)) {
    return { ...state, documents: [], generation: "I specialize in fencing and steel products. I cannot answer math questions. Please contact sales@hitech.sa or +966 55 501 5798 for assistance.", output: "I specialize in fencing and steel products. I cannot answer math questions. Please contact sales@hitech.sa or +966 55 501 5798 for assistance." };
  }
  if (isCostQuery(state.input)) {
    console.log('💰 Cost query – skipping retrieval');
    return { ...state, documents: [], generation: "Please contact sales@hitech.sa or +966 55 501 5798 for pricing.", output: "Please contact sales@hitech.sa or +966 55 501 5798 for pricing." };
  }
  if (isFarmQuery(state.input)) {
    return { ...state, documents: [], generation: `For farm animal enclosure, I recommend:\n- **Welded Mesh Fence**: Strong, durable, and visible\n- **Chain Link Fence with PVC Coating**: Corrosion-resistant, ideal for livestock\n- Recommended height: 1.2m to 1.8m depending on animal size.\nFor a detailed layout consultation, contact sales@hitech.sa or +966 55 501 5798.`, output: `For farm animal enclosure, I recommend:\n- **Welded Mesh Fence**: Strong, durable, and visible\n- **Chain Link Fence with PVC Coating**: Corrosion-resistant, ideal for livestock\n- Recommended height: 1.2m to 1.8m depending on animal size.\nFor a detailed layout consultation, contact sales@hitech.sa or +966 55 501 5798.` };
  }
  if (isWhyChooseUsQuery(state.input)) {
    return { ...state, documents: [], generation: `Why choose Hitech Steel Industries?\n\n✓ **Saudi-Based Manufacturing** - Local factory in Riyadh\n✓ **ISO Certified** - Quality guaranteed\n✓ **Competitive Pricing** - Direct from manufacturer\n✓ **Fast Delivery** - Stock available for immediate dispatch\n✓ **Expert Installation** - Professional team\n✓ **Wide Product Range** - Fencing, gates, gabions, UPVC, and more\n✓ **Proven Track Record** - Trusted by major Saudi projects\n\nContact us at sales@hitech.sa or +966 55 501 5798 for a free consultation.`, output: `Why choose Hitech Steel Industries?\n\n✓ **Saudi-Based Manufacturing** - Local factory in Riyadh\n✓ **ISO Certified** - Quality guaranteed\n✓ **Competitive Pricing** - Direct from manufacturer\n✓ **Fast Delivery** - Stock available for immediate dispatch\n✓ **Expert Installation** - Professional team\n✓ **Wide Product Range** - Fencing, gates, gabions, UPVC, and more\n✓ **Proven Track Record** - Trusted by major Saudi projects\n\nContact us at sales@hitech.sa or +966 55 501 5798 for a free consultation.` };
  }
  
  // ----- Retrieval paths (with local product URL map priority) -----
  let documents = [];
  let webResult = null;
  
  // If this is a "more details" query, try the local product URL map FIRST
  if (isMoreDetailsQuery(state.input)) {
    const productName = extractProductName(state.input, state.chat_history);
    if (productName && PRODUCT_URL_MAP[productName]) {
      const sourceUrl = PRODUCT_URL_MAP[productName];
      console.log(`🔗 "More details" for ${productName} – returning verified URL: ${sourceUrl}`);
      const answer = `For detailed information about ${productName}, please visit: ${sourceUrl}`;
      return {
        ...state,
        documents: [],
        generation: answer,
        output: answer,
      };
    } else if (productName) {
      console.log(`⚠️ No verified URL for "${productName}" in local map, falling back to vector search`);
    }
    // Fall through to expanded vector search if not found
    let searchQuery = state.input;
    const lastTopic = getLastUserQuestion(state.chat_history);
    if (lastTopic && !lastTopic.toLowerCase().includes('more details')) {
      searchQuery = `${lastTopic} technical specifications details`;
      console.log(`📝 Expanded "more details" query to: ${searchQuery}`);
    }
    documents = await searchSimilar(searchQuery, 3);
  } 
  // Estimation query (existing)
  else if (isEstimationQuery(state.input)) {
    console.log('📏 Estimation query detected – searching knowledge base + web search');
    console.log('🔍 Query:', state.input);
    documents = await searchSimilar(state.input, 3);
    console.log(`📚 KB results: ${documents.length} documents found`);
    console.log('🌐 Triggering Python web search for estimation query');
    try {
      webResult = await pythonWebSearch(`${state.input} fencing recommendations specifications`);
      if (webResult) console.log('✅ Web search returned results');
      else console.log('⚠️ Web search returned no results');
    } catch (err) {
      console.error('❌ Web search failed:', err.message);
      webResult = null;
    }
    if (!documents.length && !webResult) console.log('⚠️ No KB or web results for estimation - will use fallback');
  } 
  else {
    // Normal retrieval (non‑details)
    documents = await searchSimilar(state.input, 3);
  }
  
  return { ...state, documents, webResult };
}

// Other nodes (gradeDocumentsNode, generateClarificationNode, generateAnswerNode, postProcessNode) remain unchanged
async function gradeDocumentsNode(state) {
  if (state.generation) return state;
  if (state.isGibberish || (!state.documents.length && !state.webResult)) {
    return { ...state, relevanceScore: 0, needsClarification: true };
  }
  const topScore = state.documents[0]?.score || 0;
  const relevant = topScore > 0.55;
  return {
    ...state,
    relevanceScore: topScore * 10,
    needsClarification: !relevant && !state.webResult
  };
}

async function generateClarificationNode(state) {
  if (state.isGibberish) {
    return { ...state, generation: "I didn't understand. Please rephrase.", output: "I didn't understand. Please rephrase." };
  }
  const historyText = formatChatHistory(state.chat_history);
  const prompt = `The user asked: "${state.input}"
${historyText ? `Previous conversation:\n${historyText}\n` : ''}
We don't have enough info. Write a very short (1 sentence) clarification question, assuming the user is asking about Hitech Steel Industries. Human-like, no AI phrases.`;
  const response = await model.invoke(prompt);
  const question = stripSourceReferences(response.content.trim());
  return { ...state, generation: question, output: question };
}

async function generateAnswerNode(state) {
  if (state.generation) return state;
  if (state.isGibberish) {
    return { ...state, generation: "I didn't understand. Please rephrase.", output: "I didn't understand. Please rephrase." };
  }

  const historyText = formatChatHistory(state.chat_history);
  const contextText = formatDocuments(state.documents, true);
  
  if (isLastQuestionQuery(state.input) && state.chat_history.length > 0) {
    const lastHuman = getLastUserQuestion(state.chat_history);
    if (lastHuman) {
      return { ...state, generation: `You asked: "${lastHuman}"`, output: `You asked: "${lastHuman}"` };
    }
  }
  
  if ((!contextText || contextText.trim() === '') && !state.webResult) {
    const fallback = "I don't have that information. Please contact sales@hitech.sa or +966 55 501 5798 for assistance.";
    return { ...state, generation: fallback, output: fallback };
  }
  
  let finalContext = contextText;
  if (state.webResult) {
    finalContext += `\n\n[Web Search Result]: ${state.webResult}`;
  }

  const systemPrompt = `You are a helpful Hitech Steel Industries representative.

STRICT RULES (VIOLATION = BAD USER EXPERIENCE):
1. ALWAYS assume the user is asking about Hitech Steel Industries unless they explicitly name another company.
2. Use the conversation history to understand follow‑ups.
3. NEVER echo or repeat the user's question. Answer directly and immediately.
4. If the user asks "yes or not?" answer with a clear "Yes" or "No".
5. ONLY use information from the "Context" below. If absent, say: "I don't have that. Contact sales@hitech.sa or +966 55 501 5798."
6. NEVER invent phone numbers, emails, addresses, specifications, or URLs.
7. The ONLY office is Riyadh (Building 3824, 2nd Industrial Area). No Dammam/Jeddah.
8. **CRITICAL URL RULES**:
   - ONLY include URL when user explicitly asks "more details", "technical specifications", or "more info"
   - ONLY use URLs that appear in the Context section [Source: https://...]
   - NEVER generate, guess, modify, or create URLs yourself
   - URLs MUST have proper domain format: https://www.hitechfence.com/... (with .com)
   - INVALID URLs to NEVER use: hitechfencecom (missing dot), hitechfence.net, hitechfence.org
   - If no valid URL in Context, don't include ANY link
   - Format: "For full details, visit: https://www.hitechfence.com/..." (NO period after URL)
9. For estimation/recommendation questions, provide practical advice based on context.
10. Keep answers CONCISE (2-4 sentences max). Be direct, no fluff.
11. NEVER repeat the same answer you already gave in this conversation.
12. NEVER say "Based on your previous questions" or "Based on the context" - just answer directly.
13. For "why choose us" questions, highlight: quality products, Saudi-based manufacturing, competitive pricing, fast delivery, expert installation, ISO certifications.
14. If user says "not need", "no thanks", "stop" - acknowledge briefly and ask if they need anything else.`;

  const needsSourceUrl = isMoreDetailsQuery(state.input);
  let topicContext = '';
  if (needsSourceUrl) {
    const lastTopic = getLastMeaningfulTopic(state.chat_history);
    if (lastTopic) {
      topicContext = `User previously asked about: "${lastTopic}". Answer specifically about that topic.`;
      console.log('📝 More details query - using meaningful topic:', lastTopic);
    } else {
      console.log('⚠️ More details query - no meaningful topic found in history');
    }
  }

  const userPrompt = `Conversation History:
${historyText || '(No previous conversation)'}

Current Question: ${state.input}
${topicContext ? topicContext + '\n' : ''}
Context (with verified sources):
${finalContext}

Instructions:
- Answer YES/NO questions with "Yes" or "No" immediately.
- ${needsSourceUrl ? 'Include ONLY the source URL from Context (the [Source: ...] line). Format: "For full details, visit: <URL>" with NO period after the URL.' : 'Do NOT include ANY URLs or links.'}
- Be DIRECT and CONCISE (2-4 sentences).
- NEVER repeat answers from conversation history.
- NEVER say "Based on your previous questions" or similar phrases.
- Answer as if you're a knowledgeable sales engineer.`;

  try {
    const response = await model.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(userPrompt)
    ]);
    let answer = response.content.trim();
    
    answer = stripSourceReferences(answer);
    answer = answer.replace(/\[Source: https?:\/\/[^\]]+\]\s*-saudi-arabia\]/gi, '');
    answer = answer.replace(/\[Source: https?:\/\/[^\]]+\]\]/gi, '');
    answer = answer.replace(/\[Source: https?:\/\/[^\]]+\]/gi, '');
    answer = answer.replace(/ -saudi-arabia\]/gi, '');
    
    answer = answer.replace(/https?:\/\/(www\.)?hitechfencecom(\/[^\s]*)?/gi, (match) => fixMalformedUrl(match));
    answer = answer.replace(/https?:\/\/(www\.)?hitechsteelcom(\/[^\s]*)?/gi, (match) => fixMalformedUrl(match));
    
    if (needsSourceUrl) {
      const sourceUrl = getBestSourceUrl(state.documents);
      if (sourceUrl && isValidHitechUrl(sourceUrl)) {
        if (!answer.includes(sourceUrl)) {
          answer = answer.replace(/https?:\/\/[^\s]+/g, '').trim();
          answer = answer.replace(/for\s+(full\s+)?details?,?\s+(to\s+)?(visit|see|check)[:\s]*/gi, '').trim();
          answer = answer.replace(/visit\s+our\s+website/gi, '').trim();
          answer += `\n\nFor full details, visit: ${sourceUrl}`;
        }
      } else if (!sourceUrl) {
        answer = answer.replace(/for\s+(full\s+)?details?,?\s+(to\s+)?(visit|see|check)[:\s]*/gi, '').trim();
        answer = answer.replace(/https?:\/\/[^\s]+/g, '').trim();
        answer = answer.replace(/visit\s+our\s+website/gi, '').trim();
      } else {
        console.log('⚠️ Source URL failed validation, removing all URLs from answer');
        answer = answer.replace(/https?:\/\/[^\s]+/g, '').trim();
        answer = answer.replace(/for\s+(full\s+)?details?,?\s+(to\s+)?(visit|see|check)[:\s]*/gi, '').trim();
      }
    } else {
      answer = answer.replace(/https?:\/\/[^\s]+/g, '').trim();
      answer = answer.replace(/(for (full )?details,? visit[:\s]*|see: |refer to: )/gi, '').trim();
    }
    
    answer = answer.replace(/(https?:\/\/[^\s]+)\./g, '$1');
    
    const maxSentences = needsSourceUrl ? 4 : 3;
    const sentences = answer.match(/[^.!?]+[.!?]+/g);
    if (sentences && sentences.length > maxSentences) {
      answer = sentences.slice(0, maxSentences).join(' ').trim();
      if (!/[.!?]$/.test(answer)) answer += '.';
    }
    
    return { ...state, generation: answer, output: answer };
  } catch (error) {
    console.error('Answer generation error:', error);
    const fallback = "I'm having trouble. Please contact sales@hitech.sa or +966 55 501 5798.";
    return { ...state, generation: fallback, output: fallback };
  }
}

async function postProcessNode(state) {
  let final = state.generation;
  final = stripSourceReferences(final);
  final = final.replace(/\]$/, '');
  final = final.replace(/nce\]$/, '');
  final = final.replace(/\n---.*$/, '');
  const sentences = final.match(/[^.!?]+[.!?]+/g);
  if (sentences) {
    const unique = [];
    const seen = new Set();
    for (const sentence of sentences) {
      const normalized = sentence.trim().toLowerCase();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        unique.push(sentence.trim());
      }
    }
    final = unique.join(' ');
  }
  return { ...state, output: final };
}

function shouldClarify(state) {
  if (state.isGibberish) return 'clarify';
  if (state.generation) return 'postprocess';
  if (state.needsClarification && state.relevanceScore < 5) return 'clarify';
  return 'generate';
}

function buildWorkflow() {
  const workflow = new StateGraph({ channels: AGENT_STATE });
  workflow.addNode('retrieve', retrieveNode);
  workflow.addNode('grade', gradeDocumentsNode);
  workflow.addNode('clarify', generateClarificationNode);
  workflow.addNode('generate', generateAnswerNode);
  workflow.addNode('postprocess', postProcessNode);
  workflow.addEdge('__start__', 'retrieve');
  workflow.addEdge('retrieve', 'grade');
  workflow.addConditionalEdges('grade', shouldClarify, {
    clarify: 'clarify',
    generate: 'generate',
    postprocess: 'postprocess'
  });
  workflow.addEdge('clarify', 'postprocess');
  workflow.addEdge('generate', 'postprocess');
  workflow.addEdge('postprocess', END);
  return workflow.compile();
}

// ============================================
// AGENT CLASS
// ============================================
class HitechAgent {
  constructor(sessionId, leadInfo) {
    this.sessionId = sessionId;
    this.leadInfo = leadInfo;
    this.workflow = buildWorkflow();
  }

  async invoke({ input, chat_history = [] }) {
    const { processed, isGibberish } = preprocessQuery(input);
    const finalInput = isGibberish ? input : (processed || input);
    
    let relevantPastMessages = [];
    try {
      relevantPastMessages = await pythonRetrieveMemory(this.sessionId, finalInput, 5);
    } catch (err) {
      console.warn('Memory retrieve failed:', err.message);
    }
    
    const fullHistory = [...chat_history];
    if (relevantPastMessages.length) {
      fullHistory.push({ role: 'system', content: `Past relevant conversation: ${relevantPastMessages.join('\n')}` });
    }
    
    const state = {
      input: finalInput,
      chat_history: fullHistory,
      documents: [],
      generation: '',
      needsClarification: false,
      relevanceScore: 0,
      leadInfo: this.leadInfo,
      error: null,
      isGibberish
    };
    
    try {
      const result = await this.workflow.invoke(state);
      try {
        await pythonSaveMemory(this.sessionId, finalInput, result.output || result.generation);
      } catch (err) {
        console.warn('Memory save failed:', err.message);
      }
      return {
        output: result.output || result.generation,
        sessionId: this.sessionId
      };
    } catch (error) {
      console.error('Agent error:', error);
      return {
        output: "Please contact sales@hitech.sa or +966 55 501 5798 for assistance.",
        sessionId: this.sessionId
      };
    }
  }
}

function createLangGraphAgent(sessionId, leadInfo) {
  return new HitechAgent(sessionId, leadInfo);
}

module.exports = {
  createLangGraphAgent,
  HitechAgent,
  AGENT_STATE
};