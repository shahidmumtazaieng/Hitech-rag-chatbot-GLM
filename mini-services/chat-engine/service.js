/**
 * Hitech Fence - Chat Engine Mini-Service
 * Self-contained plain JavaScript — NO TypeScript, NO tsx, NO bun
 *
 * All chat engine logic is inlined here to avoid the z-ai-web-dev-sdk
 * crash that occurs when loading via tsx/cjs require hook.
 *
 * Endpoints:
 *   POST /chat          → Main chat handler
 *   POST /talk-to-human → Escalation handler
 *   GET  /health        → Health check
 */

'use strict';

// ============================================
// Environment Variables
// ============================================

require('dotenv').config({ path: '../../.env' });

const http = require('http');
const { URL: URLParser } = require('url');

const PORT = 3001;

// ============================================
// Prevent crashes from unhandled errors
// ============================================

process.on('uncaughtException', (err) => {
  console.error('[ChatService] UNCAUGHT EXCEPTION:', err && err.message ? err.message : err);
  // Don't exit — keep the service running
});

process.on('unhandledRejection', (reason) => {
  console.error('[ChatService] UNHANDLED REJECTION:', reason);
  // Don't exit — keep the service running
});

// ============================================
// 1. KNOWLEDGE BASE (inlined from knowledge-base.ts)
// ============================================

const COMPANY_INFO = {
  name: "Hitech Fence",
  legalName: "Hitech Steel Industries",
  website: "https://www.hitechfence.com",
  email: "sales@hitechfence.com",
  phone: "+966 55 501 5798",
  whatsapp: "+966555015798",
  address: "Building No. 3824, Nira Street, 2nd Industrial Area",
  city: "Riyadh",
  country: "Saudi Arabia",
  ceo: "Muhammad Javaid Iqbal",
  certifications: ["ISO Certified", "HCIS Compliant", "Saudi Aramco Aligned"],
  description: "Hitech Steel Industries is a leading Saudi-based manufacturer of fencing, gates, and steel solutions. We serve security and construction demands across Saudi Arabia with high-quality, locally manufactured products."
};

const CONTACT_INFO = {
  email: "sales@hitechfence.com",
  phone: "+966 55 501 5798",
  whatsapp: "+966555015798",
  contactPage: "https://www.hitechfence.com/contact-us"
};

const ALLOWED_DOMAINS = ["www.hitechfence.com", "hitechfence.com"];

const PRODUCTS = [
  {
    name: "Chain Link Fence",
    url: "https://www.hitechfence.com/chain-link-fence",
    aliases: ["chain link", "chainlink", "chain-link", "galvanized chain link", "pvc chain link", "wire mesh fence"],
    category: "Fencing",
    description: "High-quality chain link fence for security, privacy, and yard enclosure. Available in galvanized and PVC-coated options.",
    keyFeatures: ["Galvanized steel", "PVC coated options", "Various heights available", "Corrosion resistant", "Ideal for residential, commercial, and industrial use"]
  },
  {
    name: "Galvanized Chain Link Fence",
    url: "https://www.hitechfence.com/galvanized-chain-link-fence",
    aliases: ["galvanized chain link", "galvanized fence", "rust resistant chain link"],
    category: "Fencing",
    description: "Secure and rust-resistant galvanized chain link fence. Ideal for farms, villas, and industrial sites in Saudi Arabia.",
    keyFeatures: ["Hot-dip galvanized", "Rust resistant", "Farm & villa suitable", "Industrial grade"]
  },
  {
    name: "Welded Mesh Fence 3D50",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d50",
    aliases: ["3d50", "welded mesh 3d50", "3d 50", "hiweld 3d50"],
    category: "Fencing",
    description: "High-quality welded mesh fence for homes and industries. Secure, durable, anti-climb, HCIS and Aramco compliant, corrosion resistant, and customizable.",
    keyFeatures: ["Mesh Spacing: 50mm x 200mm", "Wire Thickness: 5mm", "HCIS Compliant", "Aramco Compliant", "Galvanized and PVC coated", "Anti-climb design"]
  },
  {
    name: "Welded Mesh Fence 3D38",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d38",
    aliases: ["3d38", "welded mesh 3d38", "3d 38"],
    category: "Fencing",
    description: "Industrial-grade security fencing system for public buildings and industrial sites. V-shaped profiles for additional rigidity.",
    keyFeatures: ["Industrial grade", "V-shaped profile", "High rigidity", "Public building suitable", "Anti-climb"]
  },
  {
    name: "Welded Mesh Fence 3D Extra",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d-extra",
    aliases: ["3d extra", "welded mesh 3d extra", "extra strong welded mesh"],
    category: "Fencing",
    description: "Extra strong welded mesh fence using high-quality galvanized steel combined with protective powder coating to resist corrosion, rust, and harsh weather.",
    keyFeatures: ["Extra strong", "Galvanized steel", "Powder coated", "Weather resistant", "Corrosion resistant"]
  },
  {
    name: "Welded Mesh Fence 2D656",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d656",
    aliases: ["2d656", "welded mesh 2d656", "2d 656"],
    category: "Fencing",
    description: "Reliable replacement over chain-link fences by delivering superior durability and security benefits. Double horizontal wire design.",
    keyFeatures: ["Double horizontal wire", "Superior to chain link", "High durability", "Enhanced security"]
  },
  {
    name: "Welded Mesh Fence 2D868",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d868",
    aliases: ["2d868", "welded mesh 2d868", "2d 868"],
    category: "Fencing",
    description: "High-end security boundary with double-wire mesh structure engineered for maximum durability and appearance.",
    keyFeatures: ["Double-wire mesh", "Maximum durability", "Aesthetic design", "High-end security"]
  },
  {
    name: "Welded Mesh Fence 2D868 Plus",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d868-plus",
    aliases: ["2d868 plus", "welded mesh 2d868 plus"],
    category: "Fencing",
    description: "Enhanced version of the 2D868 with additional security features for high-security applications.",
    keyFeatures: ["Enhanced 2D868", "Additional security", "High-security applications"]
  },
  {
    name: "Welded Mesh Secure 476",
    url: "https://www.hitechfence.com/welded-mesh-secure-476",
    aliases: ["secure 476", "secure476", "welded mesh secure 476"],
    category: "Fencing",
    description: "High-security welded mesh fence system with tight mesh spacing for maximum anti-climb protection.",
    keyFeatures: ["Tight mesh spacing", "Maximum anti-climb", "High-security rated"]
  },
  {
    name: "Welded Mesh Secure 476 Double",
    url: "https://www.hitechfence.com/welded-mesh-fence-secure-476-doubl",
    aliases: ["secure 476 double", "secure476 double", "double secure 476"],
    category: "Fencing",
    description: "Double-layer secure 476 mesh for ultimate security applications requiring maximum anti-climb and anti-cut protection.",
    keyFeatures: ["Double-layer", "Ultimate security", "Anti-climb & anti-cut"]
  },
  {
    name: "Security Mesh Fence",
    url: "https://www.hitechfence.com/security-mesh-fence",
    aliases: ["security mesh", "security fence", "high security mesh"],
    category: "Fencing",
    description: "Cutting-edge security mesh fence designed to deliver top-tier protection for properties and public spaces.",
    keyFeatures: ["Top-tier protection", "Property security", "Public space suitable"]
  },
  {
    name: "Anti Climb Fence",
    url: "https://www.hitechfence.com/anti-climb-fence",
    aliases: ["anti climb", "anticlimb", "anti-climb", "358 fence"],
    category: "High-Security Fencing",
    description: "Specially designed fence with small openings making it extremely difficult to climb. Ideal for high-security environments.",
    keyFeatures: ["Small mesh openings", "Impossible to grip", "Prison-grade security", "Government building suitable"]
  },
  {
    name: "Anti-Drone Fence",
    url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
    aliases: ["anti drone", "antidrone", "anti-drone", "drone fence", "uav fence"],
    category: "High-Security Fencing",
    description: "Specialized fence system designed to prevent unauthorized drone access to restricted areas. Physical aerial defense with 3m height.",
    keyFeatures: ["3m height", "Physical aerial defense", "Restricted area protection", "Anti-UAV design"]
  },
  {
    name: "Palisade Fencing",
    url: "https://www.hitechfence.com/palisade-fencing",
    aliases: ["palisade", "palisade fence", "pale fence"],
    category: "High-Security Fencing",
    description: "Robust security fencing offering added security and protection against any intrusion. A trusted high-security solution.",
    keyFeatures: ["Robust construction", "Anti-intrusion", "High-security rated", "Industrial & commercial"]
  },
  {
    name: "Ornamental Fence",
    url: "https://www.hitechfence.com/ornamental-fence",
    aliases: ["ornamental", "decorative ornamental", "elegant fence", "villa fence"],
    category: "Decorative Fencing",
    description: "Elegant ornamental fences for villas & commercial properties in Saudi Arabia. Durable, stylish & custom designs.",
    keyFeatures: ["Elegant design", "Villa suitable", "Commercial properties", "Custom designs", "Durable"]
  },
  {
    name: "Bow Top Fencing",
    url: "https://www.hitechfence.com/bow-top-fencing",
    aliases: ["bow top", "bowtop", "bow-top"],
    category: "Decorative Fencing",
    description: "Decorative bow-top fencing combining safety with aesthetic appeal. Ideal for parks, schools, and playgrounds.",
    keyFeatures: ["Decorative bow-top", "Safe design", "Park & school suitable", "Aesthetic appeal"]
  },
  {
    name: "Spike Fence",
    url: "https://www.hitechfence.com/spike-fence",
    aliases: ["spike fence", "spiked fence"],
    category: "High-Security Fencing",
    description: "Deterrent spike fencing for enhanced perimeter security. Effective visual and physical deterrent.",
    keyFeatures: ["Spike deterrent", "Enhanced security", "Visual deterrent", "Perimeter protection"]
  },
  {
    name: "Decorative Fence",
    url: "https://www.hitechfence.com/decorative-fence",
    aliases: ["decorative", "decorative fence", "aesthetic fence"],
    category: "Decorative Fencing",
    description: "Beautiful decorative fencing that combines aesthetic appeal with security functionality.",
    keyFeatures: ["Aesthetic appeal", "Security functionality", "Custom designs", "Color options"]
  },
  {
    name: "Decorative Welded Mesh Fence",
    url: "https://www.hitechfence.com/welded-mesh-decorative-fence",
    aliases: ["decorative welded mesh", "welded mesh decorative"],
    category: "Decorative Fencing",
    description: "Decorative welded mesh fence panels with PVC coating offering corrosion resistance, durability, and smooth finish.",
    keyFeatures: ["PVC coated", "Corrosion resistant", "Smooth finish", "Decorative panels"]
  },
  {
    name: "Temporary Fence",
    url: "https://www.hitechfence.com/temp-fence",
    aliases: ["temporary fence", "temp fence", "temporary fencing", "portable fence"],
    category: "Temporary Fencing",
    description: "Temporary fencing solutions for construction sites and events. Easy to deploy and relocate.",
    keyFeatures: ["Easy deployment", "Relocatable", "Construction sites", "Events suitable"]
  },
  {
    name: "Heras Fencing",
    url: "https://www.hitechfence.com/heras-fencing",
    aliases: ["heras", "heras fence", "heras panels"],
    category: "Temporary Fencing",
    description: "Industry-standard Heras fencing panels for construction sites, events, and crowd management.",
    keyFeatures: ["Industry standard", "Construction sites", "Event management", "Interlocking panels"]
  },
  {
    name: "Crowd Barriers",
    url: "https://www.hitechfence.com/crowd-barriers",
    aliases: ["crowd barrier", "crowd control", "crowd management barrier"],
    category: "Barriers",
    description: "Reliable crowd barriers for events, festivals & work zones in KSA. Easy to deploy & stack securely.",
    keyFeatures: ["Events & festivals", "Work zones", "Easy deployment", "Secure stacking"]
  },
  {
    name: "Jersey Barriers",
    url: "https://www.hitechfence.com/jersey-barriers",
    aliases: ["jersey barrier", "jersey", "concrete barrier"],
    category: "Barriers",
    description: "Concrete jersey barriers for road safety and traffic management. Heavy-duty protection for work zones.",
    keyFeatures: ["Concrete construction", "Road safety", "Traffic management", "Heavy-duty"]
  },
  {
    name: "Guard Rails",
    url: "https://www.hitechfence.com/guard-rails",
    aliases: ["guard rail", "guardrail", "road barrier", "safety rail"],
    category: "Barriers",
    description: "Road safety guard rails for highways and industrial sites. Impact-resistant and weather-proof.",
    keyFeatures: ["Highway grade", "Impact resistant", "Weather proof", "Industrial suitable"]
  },
  {
    name: "Sliding Gates",
    url: "https://www.hitechfence.com/sliding-gates",
    aliases: ["sliding gate", "sliding", "cantilever gate"],
    category: "Gates",
    description: "Space-efficient sliding gates for secure access control. Available in manual and automated options.",
    keyFeatures: ["Space efficient", "Manual & automated", "Secure access control", "Cantilever design"]
  },
  {
    name: "Swing Gates",
    url: "https://www.hitechfence.com/swing-gate",
    aliases: ["swing gate", "swing", "hinged gate"],
    category: "Gates",
    description: "Custom swing gates for homes & sites in KSA. Available in single or double gate configurations with chain link, welded mesh, steel, and HCIS installations.",
    keyFeatures: ["Single & double options", "Chain link compatible", "Welded mesh compatible", "HCIS installations"]
  },
  {
    name: "Temporary Gates",
    url: "https://www.hitechfence.com/temporary-gate",
    aliases: ["temporary gate", "temp gate", "portable gate"],
    category: "Gates",
    description: "Cutting-edge temporary gate solutions for secure entry control for pedestrians and vehicles across multiple environments.",
    keyFeatures: ["Pedestrian & vehicle", "Multi-environment", "Temporary installation", "Secure entry"]
  },
  {
    name: "Gate Automation",
    url: "https://www.hitechfence.com/gate-automation",
    aliases: ["gate automation", "automated gate", "electric gate", "motorized gate"],
    category: "Gates",
    description: "Comprehensive gate automation range including precision-engineered swing gates, sliding gates, and electric sliding gates for exceptional performance.",
    keyFeatures: ["Electric operation", "Swing & sliding", "Remote control", "Precision engineered"]
  },
  {
    name: "Parking Locks",
    url: "https://www.hitechfence.com/parking-lock",
    aliases: ["parking lock", "parking barrier", "parking post"],
    category: "Access Control",
    description: "Advanced parking lock systems offering security solutions to effectively regulate access in parking areas.",
    keyFeatures: ["Access regulation", "Parking security", "Remote operation", "Durable construction"]
  },
  {
    name: "Cable Tray System",
    url: "https://www.hitechfence.com/cable-tray-system",
    aliases: ["cable tray", "cable management", "trunking"],
    category: "Infrastructure",
    description: "Cable tray systems including perforated, ladder, wire mesh, and trunking options for cable management.",
    keyFeatures: ["Perforated trays", "Ladder type", "Wire mesh trays", "Trunking systems"]
  },
  {
    name: "BIS Metal Pipe Accessories",
    url: "https://www.hitechfence.com/metal-pipe-accessories-in-saudi-arabia",
    aliases: ["bis", "metal pipe", "pipe accessories", "pipe fittings"],
    category: "Infrastructure",
    description: "BIS metal pipe accessories for industrial and construction applications in Saudi Arabia.",
    keyFeatures: ["Industrial grade", "Construction suitable", "BIS certified", "Various fittings"]
  },
  {
    name: "Powder Coating Services",
    url: "https://www.hitechfence.com/powder-coating-services-in-saudi-arabia",
    aliases: ["powder coating", "coating", "surface treatment", "painting"],
    category: "Services",
    description: "Professional powder coating services for durable metal finishing. Available in multiple colors and finishes.",
    keyFeatures: ["Durable finish", "Multiple colors", "Corrosion protection", "Professional application"]
  },
  {
    name: "Laser Cutting Fabrication",
    url: "https://www.hitechfence.com/laser-cutting-fabrication",
    aliases: ["laser cutting", "fabrication", "custom cutting", "steel fabrication"],
    category: "Services",
    description: "Precision laser cutting and custom steel fabrication services for any project requirement.",
    keyFeatures: ["Precision cutting", "Custom fabrication", "Any project size", "Steel specialist"]
  },
  {
    name: "Welded Mesh Fence Solutions",
    url: "https://www.hitechfence.com/high-quality-welded-mesh-fence-solutions",
    aliases: ["welded mesh", "weld mesh", "welded mesh fence", "mesh fence"],
    category: "Fencing",
    description: "Complete range of welded mesh fence solutions. Mesh Spacing: 50mm x 200mm, Wire Thickness: 5mm. Ideal for residential, public parks, and schools. Both galvanized and PVC coated.",
    keyFeatures: ["Complete range", "Various specifications", "Galvanized & PVC coated", "Residential & commercial"]
  }
];

const PRODUCT_CATEGORIES = [
  { name: "Chain Link Fences", products: ["Chain Link Fence", "Galvanized Chain Link Fence"] },
  { name: "Welded Mesh Fences", products: ["Welded Mesh Fence 3D50", "Welded Mesh Fence 3D38", "Welded Mesh Fence 3D Extra", "Welded Mesh Fence 2D656", "Welded Mesh Fence 2D868", "Welded Mesh Fence 2D868 Plus", "Welded Mesh Secure 476", "Welded Mesh Secure 476 Double", "Security Mesh Fence", "Welded Mesh Fence Solutions", "Decorative Welded Mesh Fence"] },
  { name: "High-Security Fences", products: ["Anti Climb Fence", "Anti-Drone Fence", "Palisade Fencing", "Spike Fence"] },
  { name: "Decorative Fences", products: ["Ornamental Fence", "Bow Top Fencing", "Decorative Fence"] },
  { name: "Temporary Fencing", products: ["Temporary Fence", "Heras Fencing"] },
  { name: "Gates", products: ["Sliding Gates", "Swing Gates", "Temporary Gates", "Gate Automation"] },
  { name: "Barriers", products: ["Crowd Barriers", "Jersey Barriers", "Guard Rails"] },
  { name: "Access Control", products: ["Parking Locks"] },
  { name: "Infrastructure", products: ["Cable Tray System", "BIS Metal Pipe Accessories"] },
  { name: "Services", products: ["Powder Coating Services", "Laser Cutting Fabrication"] }
];

// Validate URL against whitelist
function isValidUrl(url) {
  try {
    var parsed = new URLParser(url);
    return ALLOWED_DOMAINS.includes(parsed.hostname);
  } catch (e) {
    return false;
  }
}

// Extract and validate URLs from text
function extractValidUrls(text) {
  var urlRegex = /https?:\/\/[^\s\])"'<>]+/g;
  var matches = text.match(urlRegex) || [];
  return matches
    .map(function(u) { return u.replace(/[.,;:!?]+$/, ''); })
    .filter(isValidUrl);
}

// Search for a product by query string
function findProduct(query) {
  var lower = query.toLowerCase().trim();

  // Exact match first
  var exactMatch = PRODUCTS.find(function(p) { return p.name.toLowerCase() === lower; });
  if (exactMatch) return exactMatch;

  // Alias match - longest alias first for specificity
  var bestMatch = null;
  var bestAliasLength = 0;

  for (var i = 0; i < PRODUCTS.length; i++) {
    var product = PRODUCTS[i];
    for (var j = 0; j < product.aliases.length; j++) {
      var alias = product.aliases[j];
      if (lower.includes(alias) && alias.length > bestAliasLength) {
        bestMatch = product;
        bestAliasLength = alias.length;
      }
      if (alias.includes(lower) && alias.length > bestAliasLength) {
        bestMatch = product;
        bestAliasLength = alias.length;
      }
    }
  }

  return bestMatch;
}

// Get product URL - only returns VERIFIED URLs
function getProductUrl(productName) {
  var product = findProduct(productName);
  if (product && isValidUrl(product.url)) {
    return product.url;
  }
  return null;
}

// ============================================
// 2. EMBEDDINGS (inlined from embeddings.ts)
// Uses HuggingFace Inference API for BGE-M3 (1024-dim)
// ============================================

var HF_API_KEY = process.env.HF_API_KEY;
var HF_EMBEDDING_MODEL = process.env.HF_EMBEDDING_MODEL || 'BAAI/bge-m3';
var EMBEDDING_DIMENSION = 1024;

var hfClient = null;

function getHfClient() {
  if (!hfClient) {
    if (!HF_API_KEY) throw new Error('HF_API_KEY is required');
    var HfInference = require('@huggingface/inference').HfInference;
    hfClient = new HfInference(HF_API_KEY);
  }
  return hfClient;
}

/**
 * Get embedding using HuggingFace Inference API (BGE-M3, 1024-dim)
 */
async function getEmbedding(text) {
  var hf = getHfClient();
  var input = 'Represent this sentence for searching relevant passages: ' + text;
  var result = await hf.featureExtraction({
    model: HF_EMBEDDING_MODEL,
    inputs: input,
  });

  if (Array.isArray(result)) {
    if (Array.isArray(result[0])) {
      return result[0];
    }
    return result;
  }

  throw new Error('Unexpected embedding response format from HF API');
}

/**
 * Get embeddings for multiple texts in batches via HF API
 */
async function getEmbeddings(texts) {
  var hf = getHfClient();
  var batchSize = 5;
  var allEmbeddings = [];

  for (var i = 0; i < texts.length; i += batchSize) {
    var batch = texts.slice(i, i + batchSize);
    var formattedTexts = batch.map(function(t) {
      return 'Represent this sentence for searching relevant passages: ' + t;
    });

    try {
      var batchPromises = formattedTexts.map(function(text) {
        return hf.featureExtraction({
          model: HF_EMBEDDING_MODEL,
          inputs: text,
        });
      });

      var results = await Promise.all(batchPromises);

      for (var r = 0; r < results.length; r++) {
        var result = results[r];
        if (Array.isArray(result)) {
          if (Array.isArray(result[0])) {
            allEmbeddings.push(result[0]);
          } else {
            allEmbeddings.push(result);
          }
        }
      }
    } catch (error) {
      var msg = error instanceof Error ? error.message : String(error);
      console.error('[Embeddings] Batch error:', msg);
      // Fallback to individual
      for (var k = 0; k < batch.length; k++) {
        try {
          var emb = await getEmbedding(batch[k]);
          allEmbeddings.push(emb);
        } catch (e2) {
          console.error('[Embeddings] Skipping failed embedding');
        }
      }
    }

    if (i + batchSize < texts.length) {
      await new Promise(function(resolve) { setTimeout(resolve, 200); });
    }
  }

  return allEmbeddings;
}

// Cosine similarity between two vectors
function cosineSimilarity(a, b) {
  if (a.length !== b.length) return 0;
  var dotProduct = 0;
  var normA = 0;
  var normB = 0;
  for (var i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  var denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dotProduct / denom;
}

// ============================================
// 3. PINECONE RAG (inlined from pinecone-rag.ts)
// Vector Store with BGE-M3 Embeddings
// ============================================

var PINECONE_API_KEY = process.env.PINECONE_API_KEY;
var PINECONE_INDEX_NAME = process.env.PINECONE_INDEX_NAME || 'hitech';
var PINECONE_HOST = process.env.PINECONE_HOST;

var MIN_SIMILARITY_SCORE = 0.40;
var MAX_RETRIES = 3;
var RETRY_DELAY_MS = 2000;

var pineconeClient = null;
var pineconeIndex = null;
var initPromise = null;

function sleep(ms) {
  return new Promise(function(resolve) { setTimeout(resolve, ms); });
}

async function initPinecone(retries) {
  retries = retries || MAX_RETRIES;
  if (!PINECONE_API_KEY) throw new Error('PINECONE_API_KEY is not set');

  var lastError = null;
  for (var attempt = 1; attempt <= retries; attempt++) {
    try {
      var Pinecone = require('@pinecone-database/pinecone').Pinecone;
      pineconeClient = new Pinecone({ apiKey: PINECONE_API_KEY });
      pineconeIndex = PINECONE_HOST
        ? pineconeClient.index(PINECONE_INDEX_NAME, PINECONE_HOST)
        : pineconeClient.index(PINECONE_INDEX_NAME);

      var stats = await pineconeIndex.describeIndexStats();
      console.log('[Pinecone] Connected. Index "' + PINECONE_INDEX_NAME + '" has ' + stats.totalRecordCount + ' records');
      return pineconeIndex;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error('[Pinecone] Init attempt ' + attempt + '/' + retries + ' failed:', lastError.message);
      if (attempt < retries) await sleep(RETRY_DELAY_MS);
    }
  }
  throw new Error('Pinecone init failed after ' + retries + ' attempts: ' + (lastError ? lastError.message : 'unknown'));
}

async function ensurePinecone() {
  if (pineconeIndex) return pineconeIndex;
  if (!initPromise) {
    initPromise = initPinecone().catch(function(err) {
      console.error('[Pinecone] Init failed:', err);
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

/**
 * Similarity search (RAG retrieval) with timeout
 */
async function searchSimilar(query, topK) {
  topK = topK || 5;
  try {
    var index = await ensurePinecone();

    // Get embedding with timeout
    var queryEmbedding = await Promise.race([
      getEmbedding(query),
      new Promise(function(_, reject) { setTimeout(function() { reject(new Error('Embedding timeout')); }, 15000); })
    ]);

    // Query Pinecone with timeout
    var results = await Promise.race([
      index.query({
        vector: queryEmbedding,
        topK: Math.min(topK * 2, 20),
        includeMetadata: true,
        includeValues: false
      }),
      new Promise(function(_, reject) { setTimeout(function() { reject(new Error('Pinecone query timeout')); }, 15000); })
    ]);

    // Map Pinecone results to our format
    var filtered = (results.matches || [])
      .filter(function(match) { return (match.score || 0) >= MIN_SIMILARITY_SCORE; })
      .slice(0, topK)
      .map(function(match) {
        return {
          id: match.id,
          score: match.score || 0,
          content: (match.metadata && match.metadata.content) || (match.metadata && match.metadata.text) || '',
          title: (match.metadata && match.metadata.title) || '',
          url: (match.metadata && match.metadata.urls) || (match.metadata && match.metadata.url) || '',
          category: (match.metadata && match.metadata.category) || '',
          keywords: (match.metadata && match.metadata.keywords) || '',
        };
      });

    console.log('[Pinecone] Query: "' + query.substring(0, 50) + '..." → ' + filtered.length + ' results (score ≥ ' + MIN_SIMILARITY_SCORE + ')');
    return filtered;
  } catch (error) {
    var msg = error instanceof Error ? error.message : String(error);
    console.error('[Pinecone] Search error:', msg);
    return []; // Return empty results instead of throwing to prevent server crash
  }
}

// ============================================
// 4. TAVILY SEARCH (inlined from tavily-search.ts)
// Fallback for RAG retrieval
// ============================================

var TAVILY_API_KEY = process.env.TAVILY_API_KEY;
var TAVILY_API_URL = 'https://api.tavily.com/search';

/**
 * Search the web using Tavily API - scoped to hitechfence.com
 */
async function searchWeb(query, options) {
  options = options || {};
  if (!TAVILY_API_KEY) {
    console.warn('[Tavily] API key not set, skipping web search');
    return [];
  }

  try {
    var response = await fetch(TAVILY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: TAVILY_API_KEY,
        query: query + ' site:hitechfence.com',
        search_depth: 'advanced',
        include_answer: false,
        include_raw_content: options.includeRawContent || false,
        max_results: options.maxResults || 3,
        include_domains: ['hitechfence.com'],
      }),
    });

    if (!response.ok) {
      var errText = await response.text();
      throw new Error('Tavily API error ' + response.status + ': ' + errText);
    }

    var data = await response.json();
    var results = (data.results || []).map(function(r) {
      return {
        title: r.title || '',
        url: r.url || '',
        content: r.content || '',
        score: r.score || 0,
      };
    });

    console.log('[Tavily] Query: "' + query.substring(0, 50) + '..." → ' + results.length + ' results');
    return results;
  } catch (error) {
    var msg = error instanceof Error ? error.message : String(error);
    console.error('[Tavily] Search error:', msg);
    return [];
  }
}

// ============================================
// 5. SESSION MEMORY (inlined from session-memory.ts)
// Simplified in-memory only — no Zep dependency
// ============================================

var MAX_HISTORY_MESSAGES = 20;
var SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

var memoryStore = new Map();

// Cleanup expired sessions every 30 minutes
setInterval(function() {
  var now = Date.now();
  for (var _ref of memoryStore.entries()) {
    var key = _ref[0];
    var session = _ref[1];
    if (now - session.lastActiveAt.getTime() > SESSION_TTL_MS) {
      memoryStore.delete(key);
    }
  }
}, 30 * 60 * 1000);

function validateSessionId(sessionId) {
  if (!sessionId || typeof sessionId !== 'string') {
    return 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }
  var cleaned = sessionId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length < 4 || cleaned.length > 128) {
    return 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }
  return cleaned;
}

function createSessionId() {
  return 'hitech_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
}

async function ensureSession(sessionId, metadata) {
  var sid = validateSessionId(sessionId);

  // In-memory only (no Zep)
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
    console.log('[SessionMemory] In-memory session created: ' + sid);
  }
}

async function getHistory(sessionId) {
  var sid = validateSessionId(sessionId);
  var session = memoryStore.get(sid);
  if (session) {
    return session.messages.slice(-MAX_HISTORY_MESSAGES);
  }
  return [];
}

async function saveExchange(sessionId, userMessage, assistantMessage, metadata) {
  var sid = validateSessionId(sessionId);
  var now = new Date();
  var userMsg = {
    role: 'user',
    content: userMessage,
    createdAt: now,
  };
  var assistantMsg = {
    role: 'assistant',
    content: assistantMessage,
    metadata: metadata || {},
    createdAt: now,
  };

  // In-memory only
  var session = memoryStore.get(sid);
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
  if (metadata && metadata.intent) {
    session.intentCounts[metadata.intent] = (session.intentCounts[metadata.intent] || 0) + 1;
  }
  if (metadata && metadata.product && !session.productInterests.includes(metadata.product)) {
    session.productInterests.push(metadata.product);
  }

  // Trim old messages
  if (session.messages.length > MAX_HISTORY_MESSAGES * 2) {
    session.messages = session.messages.slice(-MAX_HISTORY_MESSAGES * 2);
  }
}

async function deleteSession(sessionId) {
  var sid = validateSessionId(sessionId);
  return memoryStore.delete(sid);
}

function getMemoryStatus() {
  return {
    zepAvailable: false,
    zepUrl: 'in-memory',
    inMemorySessions: memoryStore.size,
    storage: 'memory',
  };
}

// ============================================
// 6. LLM CLIENT (z-ai-web-dev-sdk via require())
// This is the CRITICAL part — must use require(), not import()
// 
// IMPORTANT: We create a NEW ZAI instance for each LLM call.
// Reusing a singleton instance causes the process to crash on
// the 2nd+ call (likely due to internal WebSocket/connection state
// that becomes stale after the first call).
// ============================================

var ZAI_SDK = null;

// Load the SDK once at module level (the constructor, not an instance)
try {
  ZAI_SDK = require('z-ai-web-dev-sdk').default || require('z-ai-web-dev-sdk');
  console.log('[ChatService] z-ai-web-dev-sdk loaded via require()');
} catch (err) {
  console.error('[ChatService] Failed to load z-ai-web-dev-sdk:', err.message);
}

/**
 * Call LLM with a timeout to prevent hanging/crashing.
 * Creates a fresh ZAI instance for each call to avoid connection state bugs.
 */
async function callLLM(messages, timeoutMs) {
  timeoutMs = timeoutMs || 20000;
  
  if (!ZAI_SDK) {
    throw new Error('z-ai-web-dev-sdk not available');
  }
  
  // Create a FRESH instance for each call — this is critical for stability
  var zai = await ZAI_SDK.create();
  
  var completion = await Promise.race([
    zai.chat.completions.create({
      messages: messages,
      thinking: { type: 'disabled' }
    }),
    new Promise(function(_, reject) {
      setTimeout(function() { reject(new Error('LLM call timed out')); }, timeoutMs);
    }),
  ]);
  return (completion.choices && completion.choices[0] && completion.choices[0].message && completion.choices[0].message.content && completion.choices[0].message.content.trim()) || '';
}

// ============================================
// 7. URL FORMATTING UTILITIES
// CRITICAL: Never put commas directly after URLs — causes 404s
// ============================================

/**
 * Splits comma-separated URL strings from Pinecone metadata into individual URLs.
 */
function splitUrls(urlString) {
  if (!urlString) return [];
  return urlString
    .split(',')
    .map(function(u) { return u.trim(); })
    .filter(function(u) { return u.length > 0 && isValidUrl(u); });
}

/**
 * Formats an array of URLs for display — each on its own line, NO trailing commas.
 */
function formatUrlsForDisplay(urls) {
  if (urls.length === 0) return '';
  if (urls.length === 1) return urls[0];
  return '\n' + urls.map(function(u) { return '- [' + u + '](' + u + ')'; }).join('\n');
}

/**
 * Post-processes LLM output to fix any comma-concatenated URLs.
 */
function sanitizeUrlsInText(text) {
  var result = text;

  // Remove trailing punctuation from URLs (comma, period, semicolon right after URL)
  result = result.replace(/(https?:\/\/[^\s<]+?)[,;.]\s*(?=\n|$)/g, '$1');

  // Fix comma-separated URLs on same line: "url1, url2" → "url1\nurl2"
  result = result.replace(/(https?:\/\/[^\s<]+?)\s*,\s*(https?:\/\/)/g, '$1\n$2');

  // Remove any remaining trailing commas after URLs
  result = result.replace(/(https?:\/\/[^\s<]+?),/g, '$1');

  // Remove trailing periods after URLs (but not if it's part of the path)
  result = result.replace(/(https?:\/\/[^\s<]+?)\.(?=\s|$)/g, '$1');

  return result;
}

/**
 * Extract verified URLs from text for the sources array.
 */
function extractCleanUrls(text) {
  var urlRegex = /https?:\/\/[^\s<,;:.]+/g;
  var matches = text.match(urlRegex) || [];
  return matches
    .map(function(u) { return u.replace(/[,;:.]+$/, ''); })
    .filter(isValidUrl);
}

// ============================================
// 8. INTENT CLASSIFICATION (DETERMINISTIC - No LLM)
// ============================================

// Toxic/profane words
var TOXIC_PATTERNS = [
  /\bfuck/i, /\bshit/i, /\bdamn/i, /\bastard/i, /\bbitch/i, /\basshole/i,
  /\bcrap/i, /\bhell\b/i, /\bidiot/i, /\bstupid/i, /\bdumb/i, /\bretard/i,
  /\bsuck/i, /\btrash/i, /\bworthless/i, /\bgarbage/i, /\bpiss/i, /\bdick/i,
  /\bwhore/i, /\bslut/i, /\bwank/i, /\bcock/i, /\bporn/i
];

var GREETING_PATTERNS = [
  /^(hi|hello|hey|howdy|hola|greetings|salutations|yo|sup)\b/i,
  /^(good\s*(morning|afternoon|evening|day))\b/i,
  /\banyone\s+(here|there|available|home)\b/i,
  /\bis\s+anyone\s+(there|here|available)\b/i,
  /\bsomebody\s+(help|there|here)\b/i,
  /\bcan\s+anyone\s+help/i,
  /^(assalam|salaam|peace)\b/i,
  /^(marhaba|ahlan)\b/i
];

var FAREWELL_PATTERNS = [
  /^(bye|goodbye|see\s+you|later|ciao|farewell|take\s+care)\b/i,
  /^(thanks?|thank\s+you|thx|ty)\b/i,
  /^(that's?\s+all|i'm?\s+done|no\s+more|nothing\s+else)\b/i
];

var HELP_PATTERNS = [
  /^(help|what\s+can\s+you\s+do|how\s+does\s+this\s+work|what\s+do\s+you\s+know)\b/i,
  /^(i\s+need\s+help|assist|guide)\b/i
];

var COST_PATTERNS = [
  /\b(cost|price|pricing|how\s+much|quote|quotation|expensive|cheap|budget|rate|rates|fee|fees|payment|pay)\b/i,
  /\b(what\s+(does|do|is)\s+it\s+cost)\b/i,
  /\b(can\s+i\s+(afford|get\s+a\s+price))\b/i
];

var URL_REQUEST_PATTERNS = [
  /\b(url|link|website|webpage|page|visit|more\s+details?|more\s+info|full\s+details|technical\s+spec|specifications?\s+page|product\s+page)\b/i,
  /\b(where\s+can\s+i\s+(see|find|read|get|view|check))\b/i,
  /\b(send\s+me\s+(the\s+)?(link|url|page))\b/i,
  /\b(give\s+me\s+(the\s+)?(link|url|page|website))\b/i,
  /\b(i\s+want\s+to\s+(see|visit|check|view|read))\b/i,
  /\b(show\s+me\s+(the\s+)?(link|url|page|website))\b/i
];

var IDENTITY_PATTERNS = [
  /\bwho\s+are\s+you\b/i, /\bwhat\s+are\s+you\b/i, /\bwho\s+is\s+this\b/i,
  /\byour\s+name\b/i, /\bare\s+you\s+(a\s+)?(bot|robot|ai|machine|human|real)\b/i
];

var OFFICE_LOCATION_PATTERNS = [
  /\b(office|location|address|headquarters|hq|where\s+(are|is)\s+you|where\s+is\s+(your|the)\s+(office|factory|company))\b/i,
  /\b(branch|branches)\b/i,
  /\b(located\s+in|based\s+in)\b/i
];

var CEO_PATTERNS = [
  /\bceo\b/i, /\bowner\b/i, /\bfounder\b/i, /\bwho\s+(runs|leads|manages)\b/i,
  /\bwho\s+is\s+the\s+(boss|head|leader|director)\b/i
];

var CONTACT_PATTERNS = [
  /\b(contact|phone|email|whatsapp|call|reach|get\s+in\s+touch)\b/i,
  /\b(how\s+to\s+contact|how\s+can\s+i\s+(reach|contact|call|email))\b/i
];

var WHY_CHOOSE_PATTERNS = [
  /\bwhy\s+(choose|pick|select|go\s+with)\b/i,
  /\bwhat\s+makes\s+you\s+(different|special|unique|better)\b/i,
  /\b(your\s+)?(advantages?|benefits?|strengths?)\b/i,
  /\b(reasons?\s+to\s+choose)\b/i,
  /\b(why\s+should\s+i)\b/i
];

var PRODUCT_LIST_PATTERNS = [
  /\bwhat\s+(do\s+you|products?\s+do|services?\s+do)\s+you\s+(offer|have|provide|sell|make|manufacture)\b/i,
  /\b(list|show|tell)\s+(me\s+)?(your\s+)?(products?|services?|catalog|range|offerings?)\b/i,
  /\bwhat\s+(products?|services?|items?|solutions?)\b/i,
  /\byour\s+(products?|services?|range|catalog|offerings?)\b/i
];

var FARM_PATTERNS = [
  /\b(camel|rabbits?|farm|livestock|animal|goat|sheep|chicken|horse|cattle|poultry)\b/i,
  /\b(animal\s+enclosure|livestock\s+fence|farm\s+fence)\b/i
];

var RECOMMENDATION_PATTERNS = [
  /\b(suggest|recommend|which|what\s+(type|kind|size|height|thickness|diameter|gauge|dimension|spec|grade))\b/i,
  /\b(what\s+(should|would|is\s+best|is\s+better|is\s+suitable|is\s+ideal|is\s+recommended))\b/i,
  /\b(how\s+(tall|wide|thick|long|high|deep|many|much))\b/i,
  /\b(best\s+(fence|gate|mesh|barrier|wire|solution|option|choice))\b/i,
  /\b(what\s+do\s+you\s+(recommend|suggest|advise|propose))\b/i,
  /\b(compare|versus|vs|difference\s+between)\b/i,
  /\b(need\s+(a|an)\s+(fence|gate|barrier|mesh|wire|solution))\b/i,
  /\b(looking\s+for\s+(a|an|the\s+best))\b/i,
  /\b(what\s+(wire|mesh|pipe|post|rail|coating)\s+(size|thickness|diameter|gauge|grade))\b/i,
  /\b(height|diameter|thickness|gauge|dimension|specification)\s*(for|of|should)\b/i,
  /\b(estimate|estimation|calculate\s+(the\s+)?(required|needed))\b/i
];

var OUT_OF_CONTEXT_PATTERNS = [
  /\b(weather|recipe|cook|food|movie|music|game|sport|football|soccer|basketball)\b/i,
  /\b(politics|president|election|government)\b/i,
  /\b(math|calculate|equation|2\+2|3\*4)\b/i,
  /\b(joke|funny|laugh|humor)\b/i,
  /\b(date|girlfriend|boyfriend|marry|love)\b/i,
  /\b(translate|language|spanish|french|chinese)\b/i,
  /\b(code|program|software|app|developer)\b/i,
  /\b(health|doctor|medicine|symptoms?)\b/i,
  /\b(travel|hotel|flight|vacation)\b/i,
  /\b(car|vehicle|auto|motorcycle)\b/i
];

function classifyIntent(input, chatHistory) {
  var trimmed = input.trim();
  var lower = trimmed.toLowerCase();

  if (trimmed.length < 2) {
    return { intent: 'gibberish', confidence: 0.95, detectedProduct: null };
  }

  var cleaned = trimmed.replace(/\s/g, '');
  var nonAlpha = cleaned.match(/[^a-zA-Z0-9\u0600-\u06FF\s]/g) || [];
  var ratio = nonAlpha.length / cleaned.length;
  if (ratio > 0.7 && cleaned.length > 3) {
    return { intent: 'gibberish', confidence: 0.9, detectedProduct: null };
  }
  if (cleaned.length > 8 && !/[aeiou]/i.test(cleaned) && /[bcdfghjklmnpqrstvwxyz]{5,}/i.test(cleaned)) {
    return { intent: 'gibberish', confidence: 0.85, detectedProduct: null };
  }

  for (var i = 0; i < TOXIC_PATTERNS.length; i++) {
    if (TOXIC_PATTERNS[i].test(lower)) {
      return { intent: 'toxic', confidence: 0.95, detectedProduct: null };
    }
  }

  for (var i = 0; i < GREETING_PATTERNS.length; i++) {
    if (GREETING_PATTERNS[i].test(lower)) {
      return { intent: 'greeting', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < FAREWELL_PATTERNS.length; i++) {
    if (FAREWELL_PATTERNS[i].test(lower)) {
      return { intent: 'farewell', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < HELP_PATTERNS.length; i++) {
    if (HELP_PATTERNS[i].test(lower)) {
      return { intent: 'help', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < IDENTITY_PATTERNS.length; i++) {
    if (IDENTITY_PATTERNS[i].test(lower)) {
      return { intent: 'identity', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < CEO_PATTERNS.length; i++) {
    if (CEO_PATTERNS[i].test(lower) && !lower.includes('product')) {
      return { intent: 'ceo_question', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < OFFICE_LOCATION_PATTERNS.length; i++) {
    if (OFFICE_LOCATION_PATTERNS[i].test(lower)) {
      return { intent: 'office_location', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < CONTACT_PATTERNS.length; i++) {
    if (CONTACT_PATTERNS[i].test(lower)) {
      return { intent: 'contact_info', confidence: 0.85, detectedProduct: null };
    }
  }

  for (var i = 0; i < WHY_CHOOSE_PATTERNS.length; i++) {
    if (WHY_CHOOSE_PATTERNS[i].test(lower)) {
      return { intent: 'why_choose_us', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < COST_PATTERNS.length; i++) {
    if (COST_PATTERNS[i].test(lower)) {
      return { intent: 'cost_pricing', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < PRODUCT_LIST_PATTERNS.length; i++) {
    if (PRODUCT_LIST_PATTERNS[i].test(lower)) {
      return { intent: 'product_list', confidence: 0.9, detectedProduct: null };
    }
  }

  for (var i = 0; i < FARM_PATTERNS.length; i++) {
    if (FARM_PATTERNS[i].test(lower)) {
      var detectedProduct = findProduct(lower);
      return { intent: 'farm_query', confidence: 0.85, detectedProduct: detectedProduct };
    }
  }

  var fencingKeywords = /\b(fence|fencing|gate|barrier|mesh|wire|steel|security|perimeter|boundary|enclosure|guard|rail|galvaniz|coating|fabrication|cable|pipe|height|diameter|thickness|gauge|post|pvc|powder|anti.climb)\b/i;
  for (var i = 0; i < RECOMMENDATION_PATTERNS.length; i++) {
    if (RECOMMENDATION_PATTERNS[i].test(lower) && fencingKeywords.test(lower)) {
      var detectedProduct = findProduct(lower);
      return { intent: 'recommendation', confidence: 0.9, detectedProduct: detectedProduct };
    }
  }
  for (var i = 0; i < RECOMMENDATION_PATTERNS.length; i++) {
    if (RECOMMENDATION_PATTERNS[i].test(lower) && chatHistory.length > 0) {
      var recentContext = chatHistory.slice(-4).map(function(m) { return m.content.toLowerCase(); }).join(' ');
      if (fencingKeywords.test(recentContext)) {
        var detectedProduct = findProduct(lower) || findProduct(recentContext);
        return { intent: 'recommendation', confidence: 0.85, detectedProduct: detectedProduct };
      }
    }
  }

  var detectedProduct = findProduct(lower);

  var isUrlRequest = false;
  for (var i = 0; i < URL_REQUEST_PATTERNS.length; i++) {
    if (URL_REQUEST_PATTERNS[i].test(lower)) {
      isUrlRequest = true;
      break;
    }
  }

  if (isUrlRequest && detectedProduct) {
    return { intent: 'url_request', confidence: 0.9, detectedProduct: detectedProduct };
  }

  if (isUrlRequest && !detectedProduct && chatHistory.length > 0) {
    for (var i = chatHistory.length - 1; i >= 0; i--) {
      if (chatHistory[i].role === 'user') {
        var prevProduct = findProduct(chatHistory[i].content.toLowerCase());
        if (prevProduct) {
          return { intent: 'url_request', confidence: 0.85, detectedProduct: prevProduct };
        }
      }
    }
  }

  for (var i = 0; i < OUT_OF_CONTEXT_PATTERNS.length; i++) {
    if (OUT_OF_CONTEXT_PATTERNS[i].test(lower)) {
      return { intent: 'out_of_context', confidence: 0.8, detectedProduct: null };
    }
  }

  var yesNoWords = ['yes', 'no', 'yep', 'nope', 'yeah', 'nah', 'sure', 'ok', 'okay'];
  if (yesNoWords.includes(lower)) {
    return { intent: 'yes_no', confidence: 0.85, detectedProduct: null };
  }

  if (detectedProduct) {
    if (isUrlRequest) {
      return { intent: 'url_request', confidence: 0.9, detectedProduct: detectedProduct };
    }
    return { intent: 'product_question', confidence: 0.85, detectedProduct: detectedProduct };
  }

  var fencingKeywords2 = /\b(fence|fencing|gate|barrier|mesh|wire|steel|security|perimeter|boundary|enclosure|guard|rail|galvaniz|coating|fabrication|cable|pipe)\b/i;
  if (fencingKeywords2.test(lower)) {
    for (var i = 0; i < RECOMMENDATION_PATTERNS.length; i++) {
      if (RECOMMENDATION_PATTERNS[i].test(lower)) {
        return { intent: 'recommendation', confidence: 0.75, detectedProduct: null };
      }
    }
    return { intent: 'product_question', confidence: 0.7, detectedProduct: null };
  }

  return { intent: 'out_of_context', confidence: 0.6, detectedProduct: null };
}

// ============================================
// 9. DETERMINISTIC RESPONSE GENERATORS (NO LLM)
// ============================================

function greetingResponse() {
  var greetings = [
    "Hi! 👋 I'm the Hitech Steel assistant. Looking for **fencing**, **gates**, or **barriers**?",
    "Hello! 👋 Need help with our **fencing** or **steel products**?",
    "Hey! 👋 I can help with Hitech Steel products — **fences**, **gates**, **barriers**. What do you need?"
  ];
  return greetings[Math.floor(Math.random() * greetings.length)];
}

function toxicResponse() {
  return "Let's keep it professional. I'm here to help with **Hitech Steel products**.";
}

function gibberishResponse() {
  return "Could you rephrase? I help with **Hitech Steel fencing**, **gates**, and **barriers**.";
}

function identityResponse() {
  return "I'm the **Hitech Steel assistant** — fencing, gates & steel solutions.\n\n📞 " + CONTACT_INFO.phone;
}

function outOfContextResponse() {
  return "I only help with **Hitech Steel products** — fencing, gates, barriers.";
}

function costPricingResponse() {
  return "For **pricing**, contact our sales team:\n\n- 📞 " + CONTACT_INFO.phone + "\n- 📧 " + CONTACT_INFO.email;
}

function urlRequestResponse(product) {
  if (product && isValidUrl(product.url)) {
    return "**" + product.name + "**\n\n🔗 [View Product Page](" + product.url + ")";
  }
  return "Browse all products: [hitechfence.com](https://www.hitechfence.com)";
}

function officeLocationResponse() {
  return "📍 **" + COMPANY_INFO.address + "**, " + COMPANY_INFO.city + ", " + COMPANY_INFO.country + "\n\n📞 " + CONTACT_INFO.phone;
}

function ceoResponse() {
  return "**CEO:** " + COMPANY_INFO.ceo;
}

function contactInfoResponse() {
  return "- 📞 " + CONTACT_INFO.phone + "\n- 📧 " + CONTACT_INFO.email + "\n- 📍 " + COMPANY_INFO.address + ", " + COMPANY_INFO.city + "\n- 🌐 [hitechfence.com](" + COMPANY_INFO.website + ")";
}

function whyChooseUsResponse() {
  return "**Why Hitech Steel?**\n\n- ✅ **18+ years** — Saudi's leading fence manufacturer\n- ✅ **ISO Certified** & Saudi Aramco approved\n- ✅ Weather-resistant systems for Saudi climate\n- ✅ Full range: chain link, palisade, welded mesh, decorative\n- ✅ In-house powder coating & fabrication\n\n📞 " + CONTACT_INFO.phone;
}

function productListResponse() {
  var categoryList = PRODUCT_CATEGORIES.map(function(c) { return "- **" + c.name + ":** " + c.products.join(', '); }).join('\n');
  return "**Our Products:**\n\n" + categoryList + "\n\nAsk about any product for details!";
}

function farmResponse() {
  return "**Farm & Animal Enclosures:**\n\n- 🔹 **Chain Link** — corrosion-resistant, ideal for livestock\n- 🔹 **Welded Mesh** — strong & visible\n- 🔹 **Height:** 1.2m–1.8m (PVC coated for Saudi climate)\n\n📞 " + CONTACT_INFO.phone;
}

function farewellResponse() {
  var farewells = [
    "Thanks for visiting! 👋 📞 " + CONTACT_INFO.phone,
    "Goodbye! Reach us at **" + CONTACT_INFO.phone + "**",
    "Take care! 📞 " + CONTACT_INFO.phone
  ];
  return farewells[Math.floor(Math.random() * farewells.length)];
}

function helpResponse() {
  return "I can help with:\n\n- 🔹 **Product info** & specs\n- 🔹 **Recommendations** & sizing\n- 🔹 **Product page** links\n- 🔹 **Company** & contact details\n\nTry: *\"What fence height for farm?\"* or *\"Recommend mesh for security\"*";
}

function yesNoResponse() {
  return "What specifically are you looking for? I help with **fencing**, **gates**, and **steel products**.";
}

// ============================================
// 10. RAG CONTEXT BUILDER (Pinecone + Tavily Fallback)
// ============================================

async function buildRAGContext(query, product) {
  var context = '';
  var sources = [];
  var usedPinecone = false;
  var usedTavily = false;

  if (product) {
    context = 'Product: ' + product.name + '\nURL: ' + product.url + '\nCategory: ' + product.category + '\nDescription: ' + product.description + '\nKey Features: ' + product.keyFeatures.join(', ');
    sources.push(product.url);
  }

  try {
    var pineconeResults = await searchSimilar(query, 3);
    if (pineconeResults.length > 0) {
      usedPinecone = true;
      var ragContext = pineconeResults
        .map(function(r, i) {
          var entry = '[Source ' + (i + 1) + '] (score: ' + r.score.toFixed(2) + '): ' + (r.title ? r.title + ' - ' : '') + r.content;
          if (r.url) {
            var urls = splitUrls(r.url);
            if (urls.length > 0) {
              entry += '\nRelated URLs:';
              for (var u = 0; u < urls.length; u++) {
                entry += '\n- ' + urls[u];
              }
            }
          }
          return entry;
        })
        .join('\n\n');

      if (context) {
        context += '\n\n--- Additional Context from Vector DB ---\n' + ragContext;
      } else {
        context = ragContext;
      }

      for (var r = 0; r < pineconeResults.length; r++) {
        if (pineconeResults[r].url) {
          var urls = splitUrls(pineconeResults[r].url);
          for (var u = 0; u < urls.length; u++) {
            sources.push(urls[u]);
          }
        }
      }
    }
  } catch (error) {
    var msg = error instanceof Error ? error.message : String(error);
    console.error('[ChatEngine] Pinecone RAG failed:', msg);
  }

  if (!usedPinecone) {
    try {
      var tavilyResults = await searchWeb(query);
      if (tavilyResults.length > 0) {
        usedTavily = true;
        var tavilyContext = tavilyResults
          .map(function(r, i) { return '[Web Source ' + (i + 1) + ']: ' + r.content; })
          .join('\n\n');

        if (context) {
          context += '\n\n--- Additional Context from Web Search ---\n' + tavilyContext;
        } else {
          context = tavilyContext;
        }

        for (var r = 0; r < tavilyResults.length; r++) {
          if (tavilyResults[r].url && isValidUrl(tavilyResults[r].url)) {
            sources.push(tavilyResults[r].url);
          }
        }
      }
    } catch (error) {
      var msg = error instanceof Error ? error.message : String(error);
      console.error('[ChatEngine] Tavily fallback failed:', msg);
    }
  }

  if (!context) {
    var lower = query.toLowerCase();
    var relevantProducts = PRODUCTS.filter(function(p) {
      return p.aliases.some(function(a) { return lower.includes(a); }) ||
             p.name.toLowerCase().includes(lower) ||
             p.description.toLowerCase().includes(lower) ||
             p.category.toLowerCase().includes(lower);
    });

    if (relevantProducts.length > 0) {
      context = relevantProducts.map(function(p) {
        return 'Product: ' + p.name + '\nURL: ' + p.url + '\nCategory: ' + p.category + '\nDescription: ' + p.description + '\nKey Features: ' + p.keyFeatures.join(', ');
      }).join('\n\n');
      for (var p = 0; p < relevantProducts.length; p++) {
        sources.push(relevantProducts[p].url);
      }
    } else {
      context = 'Company: ' + COMPANY_INFO.name + ' (' + COMPANY_INFO.legalName + ')\nDescription: ' + COMPANY_INFO.description + '\nCategories: ' + PRODUCT_CATEGORIES.map(function(c) { return c.name; }).join(', ') + '\nContact: ' + CONTACT_INFO.email + ', ' + CONTACT_INFO.phone;
    }
  }

  return { context: context, sources: sources, usedPinecone: usedPinecone, usedTavily: usedTavily };
}

// ============================================
// 11. LLM-POWERED RESPONSES
// ============================================

/**
 * Generate a product-specific answer using RAG + LLM
 */
async function generateProductAnswer(query, product, chatHistory) {
  var ragResult = await buildRAGContext(query, product);
  var context = ragResult.context;
  var sources = ragResult.sources;
  var usedPinecone = ragResult.usedPinecone;
  var usedTavily = ragResult.usedTavily;

  var recentHistory = chatHistory.slice(-6);
  var historyText = recentHistory
    .map(function(m) { return (m.role === 'user' ? 'Customer' : 'Assistant') + ': ' + m.content; })
    .join('\n');

  var systemPrompt = 'You are a sales engineer for Hitech Steel Industries (hitechfence.com), a Saudi fencing & steel manufacturer.\n\nABSOLUTE RULES:\n1. ONLY use information from the Context. NEVER invent anything.\n2. NEVER generate URLs. Say "Ask me for the product link" instead.\n3. NEVER provide prices. Say "Contact sales for pricing."\n4. NEVER mention competitors.\n5. Answer DIRECTLY — no filler, no echoing the question.\n6. MAXIMUM 2 sentences. Be ultra-concise.\n7. If context lacks the answer: "I don\'t have that info. Contact sales: ' + CONTACT_INFO.email + ' or ' + CONTACT_INFO.phone + '."\n8. NEVER repeat earlier responses.\n9. Only office: Riyadh, Saudi Arabia.\n10. Only contact: ' + CONTACT_INFO.email + ', ' + CONTACT_INFO.phone + '\n11. NEVER put commas directly after URLs.\n12. Use **bold** for product names and key specs. Use Markdown formatting.';

  var userPrompt = 'Context:\n' + context + '\n\n' + (historyText ? 'History:\n' + historyText + '\n' : '') + 'Question: ' + query + '\n\nAnswer in 1-2 sentences max using Markdown formatting. No URLs. Direct and concise.';

  try {
    var answer = await callLLM([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]);

    // Strip hallucinated URLs from LLM output
    var allUrls = answer.match(/https?:\/\/[^\s]+/g) || [];
    for (var i = 0; i < allUrls.length; i++) {
      answer = answer.replace(allUrls[i], '').trim();
    }

    // Clean up filler phrases
    answer = answer.replace(/visit\s+(our\s+)?(website|page|link)[.:,]?\s*/gi, '').trim();
    answer = answer.replace(/for\s+more\s+(details?|info(?:rmation)?)\s*(visit|check|see|click)[.:,]?\s*/gi, '').trim();
    answer = answer.replace(/check\s+out\s+our\s+(website|page)[.:,]?\s*/gi, '').trim();
    answer = answer.replace(/based\s+on\s+(the\s+)?(context|information|provided|above)[,:\s]*/gi, '').trim();
    answer = answer.replace(/according\s+to\s+(the\s+)?(context|information|provided|above)[,:\s]*/gi, '').trim();

    // Sanitize any remaining URLs in the text
    answer = sanitizeUrlsInText(answer);

    if (answer && !/[.!?]$/.test(answer)) {
      answer += '.';
    }

    return {
      answer: answer || 'Contact our sales team: ' + CONTACT_INFO.email + ' or ' + CONTACT_INFO.phone + '.',
      sources: sources,
      usedPinecone: usedPinecone,
      usedTavily: usedTavily
    };
  } catch (error) {
    var msg = error instanceof Error ? error.message : String(error);
    console.error('[ChatEngine] LLM error:', msg);
    return {
      answer: 'Please contact sales: ' + CONTACT_INFO.email + ' or ' + CONTACT_INFO.phone + '.',
      sources: [],
      usedPinecone: false,
      usedTavily: false
    };
  }
}

/**
 * Recommendation/estimation response — always uses RAG → Tavily → Contact fallback
 */
async function recommendationResponse(query, product, chatHistory) {
  var ragResult = await buildRAGContext(query, product);
  var context = ragResult.context;
  var sources = ragResult.sources;
  var usedPinecone = ragResult.usedPinecone;
  var usedTavily = ragResult.usedTavily;

  var recentHistory = chatHistory.slice(-4);
  var historyText = recentHistory
    .map(function(m) { return (m.role === 'user' ? 'Customer' : 'Assistant') + ': ' + m.content; })
    .join('\n');

  var systemPrompt = 'You are a technical sales engineer for Hitech Steel Industries (hitechfence.com), a Saudi fencing & steel manufacturer.\n\nRULES:\n1. ONLY use information from the Context. NEVER invent specs, dimensions, or values.\n2. If context has the answer, give it directly in 1-2 sentences.\n3. NEVER generate URLs. Say "Ask me for the product link" instead.\n4. NEVER provide prices. Say "Contact sales for pricing."\n5. If context lacks specific specs/dimensions, say: "For specific dimensions and recommendations, contact our engineering team: ' + CONTACT_INFO.phone + ' or ' + CONTACT_INFO.email + '."\n6. Be direct — no filler, no echoing.\n7. MAXIMUM 2-3 sentences.\n8. NEVER put commas after URLs.\n9. Use **bold** for product names and key terms. Use bullet lists with - for multiple items.';

  var userPrompt = 'Context:\n' + context + '\n\n' + (historyText ? 'History:\n' + historyText + '\n' : '') + 'Question: ' + query + '\n\nAnswer concisely using Markdown formatting. If the context doesn\'t contain specific specs/dimensions, redirect to our engineering team.';

  try {
    var answer = await callLLM([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]);

    // Strip hallucinated URLs from LLM output
    var allUrls = answer.match(/https?:\/\/[^\s]+/g) || [];
    for (var i = 0; i < allUrls.length; i++) {
      answer = answer.replace(allUrls[i], '').trim();
    }

    // Clean filler phrases
    answer = answer.replace(/based\s+on\s+(the\s+)?(context|information|provided|above)[,:\s]*/gi, '').trim();
    answer = answer.replace(/according\s+to\s+(the\s+)?(context|information|provided|above)[,:\s]*/gi, '').trim();
    answer = answer.replace(/visit\s+(our\s+)?(website|page|link)[.:,]?\s*/gi, '').trim();

    // Sanitize any remaining URLs
    answer = sanitizeUrlsInText(answer);

    if (answer && !/[.!?]$/.test(answer)) {
      answer += '.';
    }

    // If LLM couldn't answer from context, append contact fallback
    if (!answer || answer.includes("doesn't have") || answer.includes("don't have") || answer.includes("contact our")) {
      return {
        answer: answer || 'For specific recommendations, contact our engineering team:\n\n- 📞 ' + CONTACT_INFO.phone + '\n- 📧 ' + CONTACT_INFO.email,
        sources: sources,
        usedPinecone: usedPinecone,
        usedTavily: usedTavily
      };
    }

    // If we used Tavily (not Pinecone), add a note that they should verify with sales
    if (usedTavily && !usedPinecone) {
      answer += '\n\nFor confirmed specs, contact: 📞 ' + CONTACT_INFO.phone;
    }

    return { answer: answer, sources: sources, usedPinecone: usedPinecone, usedTavily: usedTavily };
  } catch (error) {
    var msg = error instanceof Error ? error.message : String(error);
    console.error('[ChatEngine] LLM error (recommendation):', msg);
    return {
      answer: 'For recommendations, contact our engineering team:\n\n- 📞 ' + CONTACT_INFO.phone + '\n- 📧 ' + CONTACT_INFO.email,
      sources: [],
      usedPinecone: false,
      usedTavily: false
    };
  }
}

// ============================================
// 12. MAIN CHAT HANDLER
// ============================================

async function handleChat(message, chatHistory) {
  var result = classifyIntent(message, chatHistory);
  var intent = result.intent;
  var detectedProduct = result.detectedProduct;

  console.log('[ChatEngine] Intent: ' + intent + ' | Product: ' + (detectedProduct ? detectedProduct.name : 'none') + ' | Msg: "' + message.substring(0, 50) + '"');

  var answer;
  var url;
  var sources = [];
  var usedPinecone = false;
  var usedTavily = false;

  switch (intent) {
    case 'greeting':
      answer = greetingResponse();
      break;
    case 'toxic':
      answer = toxicResponse();
      break;
    case 'gibberish':
      answer = gibberishResponse();
      break;
    case 'identity':
      answer = identityResponse();
      break;
    case 'out_of_context':
      answer = outOfContextResponse();
      break;
    case 'cost_pricing':
      answer = costPricingResponse();
      break;
    case 'url_request':
      if (detectedProduct) {
        answer = urlRequestResponse(detectedProduct);
        url = detectedProduct.url;
      } else {
        answer = 'Browse all products: [hitechfence.com](https://www.hitechfence.com)';
      }
      break;
    case 'office_location':
      answer = officeLocationResponse();
      break;
    case 'ceo_question':
      answer = ceoResponse();
      break;
    case 'contact_info':
      answer = contactInfoResponse();
      break;
    case 'why_choose_us':
      answer = whyChooseUsResponse();
      break;
    case 'product_list':
      answer = productListResponse();
      break;
    case 'farm_query':
      answer = farmResponse();
      break;
    case 'farewell':
      answer = farewellResponse();
      break;
    case 'help':
      answer = helpResponse();
      break;
    case 'yes_no':
      answer = yesNoResponse();
      break;
    case 'product_question':
      var pResult = await generateProductAnswer(message, detectedProduct, chatHistory);
      answer = pResult.answer;
      sources = pResult.sources;
      usedPinecone = pResult.usedPinecone;
      usedTavily = pResult.usedTavily;
      if (detectedProduct) {
        url = detectedProduct.url;
      }
      break;
    case 'recommendation':
      var rResult = await recommendationResponse(message, detectedProduct, chatHistory);
      answer = rResult.answer;
      sources = rResult.sources;
      usedPinecone = rResult.usedPinecone;
      usedTavily = rResult.usedTavily;
      if (detectedProduct) {
        url = detectedProduct.url;
      }
      break;
    default:
      answer = outOfContextResponse();
  }

  // Final sanitization: ensure no trailing commas after URLs in the final answer
  answer = sanitizeUrlsInText(answer);

  // Clean sources array: ensure no trailing punctuation
  var cleanSources = sources.map(function(s) { return s.replace(/[,;:.]+$/, ''); }).filter(isValidUrl);

  return {
    answer: answer,
    intent: intent,
    product: detectedProduct ? detectedProduct.name : undefined,
    url: url,
    sources: cleanSources,
    usedPinecone: usedPinecone,
    usedTavily: usedTavily
  };
}

// ============================================
// HTTP SERVER HELPERS
// ============================================

function parseBody(req) {
  return new Promise(function(resolve, reject) {
    var chunks = [];
    req.on('data', function(chunk) { chunks.push(chunk); });
    req.on('end', function() { resolve(Buffer.concat(chunks).toString('utf-8')); });
    req.on('error', reject);
  });
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function sendJSON(res, statusCode, data) {
  var body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    ...corsHeaders(),
  });
  res.end(body);
}

function sendError(res, statusCode, message) {
  sendJSON(res, statusCode, { error: message });
}

// ============================================
// ROUTE: POST /chat
// ============================================

async function handleChatRoute(req, res) {
  try {
    var body = await parseBody(req);
    var parsed = JSON.parse(body);
    var message = parsed.message;
    var rawSessionId = parsed.sessionId;
    var leadInfo = parsed.leadInfo;

    if (!message || typeof message !== 'string') {
      sendError(res, 400, 'Message is required');
      return;
    }

    if (message.length > 1000) {
      sendError(res, 400, 'Message too long (max 1000 characters)');
      return;
    }

    // Validate or create session ID
    var sessionId = rawSessionId
      ? validateSessionId(rawSessionId)
      : createSessionId();

    // Ensure session exists
    var sessionMetadata = {};
    if (leadInfo) {
      if (leadInfo.fullName) sessionMetadata.leadName = leadInfo.fullName;
      if (leadInfo.email) sessionMetadata.leadEmail = leadInfo.email;
      if (leadInfo.phone) sessionMetadata.leadPhone = leadInfo.phone;
      if (leadInfo.company) sessionMetadata.company = leadInfo.company;
      if (leadInfo.inquiryType) sessionMetadata.inquiryType = leadInfo.inquiryType;
    }
    await ensureSession(
      sessionId,
      Object.keys(sessionMetadata).length > 0 ? sessionMetadata : undefined
    );

    // Get conversation history
    var history = await getHistory(sessionId);

    // Call the chat engine with timeout
    var result = await Promise.race([
      handleChat(message, history),
      new Promise(function(_, reject) {
        setTimeout(function() { reject(new Error('Chat engine timeout after 30s')); }, 30000);
      }),
    ]);

    // Save exchange
    await saveExchange(sessionId, message, result.answer, {
      intent: result.intent,
      product: result.product || undefined,
      url: result.url || undefined,
      usedPinecone: result.usedPinecone,
      usedTavily: result.usedTavily,
    });

    // Clean sources
    var cleanSources = (result.sources || [])
      .map(function(s) { return s.replace(/[,;:.]+$/, ''); })
      .filter(isValidUrl);

    sendJSON(res, 200, {
      success: true,
      response: result.answer,
      intent: result.intent,
      product: result.product || null,
      url: result.url || null,
      sources: cleanSources,
      usedPinecone: result.usedPinecone || false,
      usedTavily: result.usedTavily || false,
      sessionId: sessionId,
    });
  } catch (error) {
    console.error('[ChatService] Chat error:', error && error.message ? error.message : error);
    try {
      sendJSON(res, 500, {
        error: 'Failed to process your message. Please try again.',
        details: error && error.message ? error.message : 'Unknown error',
      });
    } catch (sendErr) {
      console.error('[ChatService] Failed to send error response:', sendErr && sendErr.message);
    }
  }
}

// ============================================
// ROUTE: POST /talk-to-human
// ============================================

async function handleTalkToHumanRoute(req, res) {
  try {
    var body = await parseBody(req);
    var parsed = JSON.parse(body);
    var rawSessionId = parsed.sessionId;
    var notes = parsed.notes;
    var leadInfo = parsed.leadInfo;

    if (!rawSessionId) {
      sendError(res, 400, 'Session ID is required');
      return;
    }

    var sessionId = validateSessionId(rawSessionId);

    console.log('[ChatService] Escalation for session: ' + sessionId);
    console.log('[ChatService] Notes: ' + (notes || 'None'));

    await saveExchange(
      sessionId,
      '[User requested to talk to a human]',
      'Escalation processed. A representative will contact the user shortly.',
      { intent: 'escalation', usedPinecone: false, usedTavily: false }
    );

    sendJSON(res, 200, {
      success: true,
      message: 'Escalation request received. A representative will be in touch shortly.',
    });
  } catch (error) {
    console.error('[ChatService] Talk-to-human error:', error && error.message ? error.message : error);
    sendJSON(res, 500, { error: 'Failed to process escalation.' });
  }
}

// ============================================
// ROUTE: GET /health
// ============================================

function handleHealthRoute(req, res) {
  var memoryStatus = getMemoryStatus();

  sendJSON(res, 200, {
    status: 'healthy',
    service: 'Chat Engine Mini-Service',
    version: '2.0.0',
    port: PORT,
    inlined: true,
    runtime: 'plain-nodejs',
    memory: memoryStatus,
  });
}

// ============================================
// HTTP SERVER
// ============================================

var server = http.createServer(async function(req, res) {
  var url = (req.url || '/').split('?')[0]; // Strip query params
  var method = req.method || 'GET';

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  try {
    if (url === '/chat' && method === 'POST') {
      await handleChatRoute(req, res);
    } else if (url === '/talk-to-human' && method === 'POST') {
      await handleTalkToHumanRoute(req, res);
    } else if (url === '/health' && method === 'GET') {
      handleHealthRoute(req, res);
    } else {
      sendError(res, 404, 'Not found');
    }
  } catch (error) {
    console.error('[ChatService] Unhandled route error:', error && error.message ? error.message : error);
    try {
      sendError(res, 500, 'Internal server error');
    } catch (e) {
      // Response might already be sent
    }
  }
});

server.listen(PORT, function() {
  console.log('[ChatService] 🚀 Chat Engine Mini-Service running on port ' + PORT);
  console.log('[ChatService] Version: 2.0.0 (plain Node.js, all logic inlined)');
  console.log('[ChatService] Endpoints:');
  console.log('[ChatService]   POST /chat          → Main chat handler');
  console.log('[ChatService]   POST /talk-to-human  → Escalation handler');
  console.log('[ChatService]   GET  /health         → Health check');
});

server.on('error', function(err) {
  console.error('[ChatService] Server error:', err.message);
});

// Graceful shutdown
function shutdown() {
  console.log('[ChatService] Shutting down gracefully...');
  server.close(function() {
    console.log('[ChatService] Server closed.');
    process.exit(0);
  });
  // Force exit after 5s
  setTimeout(function() { process.exit(0); }, 5000);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
