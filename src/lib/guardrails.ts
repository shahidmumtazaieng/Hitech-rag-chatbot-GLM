/**
 * Hitech Fence - Comprehensive Guardrails Module
 *
 * Three-layer defense against hallucination:
 *   1. INPUT CLASSIFICATION  — deterministic intent detection, no LLM needed
 *   2. RESPONSE VALIDATION   — post-process LLM output, strip hallucinated URLs/prices
 *   3. SYSTEM PROMPT BUILDER — strict rules for the LLM when it IS used
 *
 * KEY PRINCIPLES:
 * - NEVER use LLM for greetings, offensive input, spam, or out-of-context queries
 * - NEVER let LLM generate unverified URLs — only use knowledge base whitelist
 * - NEVER let LLM provide prices — always redirect to sales team
 * - Classify intent BEFORE deciding whether to use LLM
 * - Validate every LLM response before sending to user
 */

import {
  findProduct,
  findProductsByCompliance,
  isComplianceQuery,
  PRODUCTS,
  PRODUCT_CATEGORIES,
  COMPANY_INFO,
  CONTACT_INFO,
  isValidUrl,
  type ProductEntry,
} from './knowledge-base';

// ============================================
// 1. INPUT CLASSIFICATION
// ============================================

export type InputType =
  | 'greeting'
  | 'farewell'
  | 'offensive'
  | 'spam'
  | 'irrelevant'
  | 'gibberish'
  | 'url_request'
  | 'price_request'
  | 'product_inquiry'
  | 'product_list'
  | 'compliance_inquiry'
  | 'contact_inquiry'
  | 'company_inquiry'
  | 'why_choose'
  | 'ceo_question'
  | 'office_location'
  | 'farm_inquiry'
  | 'recommendation'
  | 'estimation_calc'
  | 'help'
  | 'yes_no'
  | 'general_inquiry';

export interface ClassificationResult {
  type: InputType;
  confidence: number;
  handled: boolean;        // if true → return deterministic response, skip LLM
  response?: string;       // pre-built deterministic response (when handled=true)
  detectedProduct: ProductEntry | null;
}

// ── Offensive / vulgar patterns ──
const OFFENSIVE_PATTERNS = [
  /\bfuck/i, /\bshit/i, /\bdamn/i, /\bastard/i, /\bbitch/i, /\basshole/i,
  /\bcrap/i, /\bhell\b/i, /\bidiot/i, /\bstupid/i, /\bdumb/i, /\bretard/i,
  /\bsuck/i, /\btrash/i, /\bworthless/i, /\bgarbage/i, /\bpiss/i, /\bdick/i,
  /\bwhore/i, /\bslut/i, /\bwank/i, /\bcock/i, /\bporn/i,
  /\bwtf\b/i, /\bstfu\b/i,
];

// ── Spam patterns ──
const SPAM_PATTERNS = [
  /\bbuy viagra/i, /\bfree money/i, /\bclick here\b/i, /\bcrypto/i,
  /\bbitcoin/i, /\blottery/i, /\bprince\b/i, /\binheritance/i,
  /\bwire transfer/i, /\bmlm\b/i, /\bpyramid/i,
];

// ── Greeting patterns ──
const GREETING_PATTERNS = [
  /^(hi|hello|hey|howdy|hola|greetings|salutations|yo|sup)\b/i,
  /^(good\s*(morning|afternoon|evening|day))\b/i,
  /\banyone\s+(here|there|available|home)\b/i,
  /\bis\s+anyone\s+(there|here|available)\b/i,
  /\bsomebody\s+(help|there|here)\b/i,
  /\bcan\s+anyone\s+help/i,
  /^(assalam|asalam|salaam|salam|aslam)\b/i,
  /\b(asalamu?\s*(alaikum|alkum|alikum|alaikom))/i,
  /\b(alaikum|walaikum|walaikumussalam)\b/i,
  /\b(marhaba|ahlan|hala)\b/i,
  /^(how\s+are\s+you|how\s+r\s+u|how\s+do\s+you\s+do|how's\s+it\s+going)\b/i,
  /\bkaise\s+ho/i,
  /\bkya\s+hal/i,
];

// ── Farewell patterns ──
const FAREWELL_PATTERNS = [
  /^(bye|goodbye|see\s+you|later|ciao|farewell|take\s+care)\b/i,
  /^(thanks?|thank\s+you|thx|ty)\b/i,
  /^(that's?\s+all|i'm?\s+done|no\s+more|nothing\s+else)\b/i,
];

// ── Yes / No patterns (short messages only) ──
// These are handled contextually — if the user says "yes" or "no" without
// product context, we give a helpful redirect instead of repeating the
// last product recommendation.
const YES_NO_PATTERNS = [
  /^(yes|yeah|yep|yup|sure|ok|okay|absolutely|correct|right|exactly|indeed)\s*\??\s*$/i,
  /^(no|nope|nah|nay|not\s+really|not\s+at\s+all|don't|dont)\s*\??\s*$/i,
];

// ── Casual conversation patterns (social messages that aren't product inquiries) ──
// These match social/small-talk messages that should get a friendly redirect,
// not the full welcome template and NOT a company_inquiry classification.
const CASUAL_PATTERNS = [
  /^(what\s+are\s+you\s+doing|what('s|\s+is)\s+up|how's\s+it\s+going)\b/i,
  /\b(nice\s+to\s+meet\s+you|pleased\s+to\s+meet\s+you|good\s+to\s+see\s+you)\b/i,
  /\bwhat\s+do\s+you\s+do\b/i,
  /\bhow\s+about\s+you\b/i,
];

// ── Category detection patterns ──
// Maps fencing category terms to PRODUCT_CATEGORIES entries.
// Used when the user asks about a main category (e.g., "what kind of welded mesh").
const CATEGORY_PATTERNS = [
  { pattern: /\b(welded\s*mesh)\b/i, category: "Welded Mesh Fences" },
  { pattern: /\b(chain\s*link)\b/i, category: "Chain Link Fences" },
  { pattern: /\b(high[\s-]*security)\b/i, category: "High-Security Fences" },
  { pattern: /\b(decorative)\b/i, category: "Decorative Fences" },
  { pattern: /\b(temporary)\b/i, category: "Temporary Fencing" },
  { pattern: /\b(gates?)\b/i, category: "Gates" },
  { pattern: /\b(barriers?)\b/i, category: "Barriers" },
  { pattern: /\b(palisade)\b/i, category: "High-Security Fences" },
  { pattern: /\b(anti[\s-]*climb)\b/i, category: "High-Security Fences" },
  { pattern: /\b(anti[\s-]*drone)\b/i, category: "High-Security Fences" },
  { pattern: /\b(spike)\b/i, category: "High-Security Fences" },
  { pattern: /\b(ornamental)\b/i, category: "Decorative Fences" },
  { pattern: /\b(bow\s*top)\b/i, category: "Decorative Fences" },
  { pattern: /\b(heras)\b/i, category: "Temporary Fencing" },
  { pattern: /\b(crowd)\b/i, category: "Barriers" },
  { pattern: /\b(jersey)\b/i, category: "Barriers" },
  { pattern: /\b(guard\s*rail)\b/i, category: "Barriers" },
  { pattern: /\b(parking\s*lock)\b/i, category: "Access Control" },
  { pattern: /\b(cable\s*tray)\b/i, category: "Infrastructure" },
  { pattern: /\b(powder\s*coating)\b/i, category: "Services" },
  { pattern: /\b(laser\s*cutting)\b/i, category: "Services" },
  { pattern: /\b(galvaniz[ea])\b/i, category: "Chain Link Fences" },
];

function detectCategory(query: string): { category: typeof PRODUCT_CATEGORIES[number]; matchedTerm: string } | null {
  const lower = query.toLowerCase();
  for (const { pattern, category } of CATEGORY_PATTERNS) {
    const match = pattern.exec(lower);
    if (match) {
      const cat = PRODUCT_CATEGORIES.find(c => c.name === category);
      if (cat) return { category: cat, matchedTerm: match[0] };
    }
  }
  return null;
}

// ── Help patterns ──
const HELP_PATTERNS = [
  /^(help|what\s+can\s+you\s+do|how\s+does\s+this\s+work|what\s+do\s+you\s+know)\b/i,
  /^(i\s+need\s+help|assist|guide)\b/i,
];

// ── Price patterns ──
const PRICE_PATTERNS = [
  /\b(cost|price|pricing|how\s+much|quote|quotation|expensive|cheap|budget|rate|rates|fee|fees|payment|pay)\b/i,
  /\b(what\s+(does|do|is)\s+it\s+cost)\b/i,
  /\b(can\s+i\s+(afford|get\s+a\s+price))\b/i,
  /\b(sar|riyal|usd|dollar|rs\.?|₹|\$)\s?\d/i,
  /\d[\d,.\s]*\s?(sar|riyal|usd|dollar)/i,
];

// ── URL request patterns ──
// NOTE: "link" is excluded from standalone match to avoid matching
// "chain link fence". Use more specific phrases instead.
const URL_REQUEST_PATTERNS = [
  /\b(url|website|webpage|web\s+page|product\s+page|page\s+link)\b/i,
  /\bpage\s+(for|of|link)\b/i,
  /\b(more\s+details?|more\s+info|full\s+details|technical\s+spec|specifications?\s+page)\b/i,
  /\b(where\s+can\s+i\s+(see|find|read|get|view|check))\b/i,
  /\b(send\s+me\s+(the\s+)?(link|url|page))\b/i,
  /\b(give\s+me\s+(the\s+)?(link|url|page|website))\b/i,
  /\b(i\s+want\s+to\s+(see|visit|check|view|read))\b/i,
  /\b(show\s+me\s+(the\s+)?(link|url|page|website))\b/i,
  /\b(link\s+for|link\s+to|url\s+for|url\s+to)\b/i,
  /\b(visit\s+(the\s+)?(page|website|site|link))\b/i,
  /\bnavigate\b/i,
  /\b(direct\s+me|direct\s+link)\b/i,
  /\b(need\s+(more|full|extra)\s+details?\s*(about\s+(it|this|that))?)\b/i,
];

// ── Contact inquiry patterns ──
const CONTACT_PATTERNS = [
  /\b(contact|phone|email|whatsapp|call|reach|get\s+in\s+touch)\b/i,
  /\b(how\s+to\s+contact|how\s+can\s+i\s+(reach|contact|call|email))\b/i,
];

// ── Office location patterns ──
const OFFICE_LOCATION_PATTERNS = [
  /\b(office|location|address|headquarters|hq|where\s+(are|is)\s+you|where\s+is\s+(your|the)\s+(office|factory|company))\b/i,
  /\b(branch|branches)\b/i,
  /\b(located\s+in|based\s+in)\b/i,
];

// ── CEO patterns ──
const CEO_PATTERNS = [
  /\bceo\b/i, /\bowner\b/i, /\bfounder\b/i,
  /\bwho\s+(runs|leads|manages)\b/i,
  /\bwho\s+is\s+the\s+(boss|head|leader|director)\b/i,
];

// ── Company inquiry patterns ──
const COMPANY_PATTERNS = [
  /\b(hitech|company|about|who\s+are\s+you)\b/i,
  /\bwhat\s+are\s+you\s*$/i, // "what are you" only when standalone (not "what are you doing?")
  /\btell\s+me\s+about\s+(hitech|the\s+company)\b/i,
];

// ── Why choose us patterns ──
const WHY_CHOOSE_PATTERNS = [
  /\bwhy\s+(choose|pick|select|go\s+with)\b/i,
  /\bwhat\s+makes\s+you\s+(different|special|unique|better)\b/i,
  /\b(your\s+)?(advantages?|benefits?|strengths?)\b/i,
  /\b(reasons?\s+to\s+choose)\b/i,
  /\b(why\s+should\s+i)\b/i,
];

// ── Product list patterns ──
// NOTE: Also handles "what's", "whats", "what're" contractions/typos
const PRODUCT_LIST_PATTERNS = [
  /\bwhat'?s?\s+(do\s+you|products?\s+do|services?\s+do)\s+you\s+(offer|have|provide|sell|make|manufacture)\b/i,
  /\b(list|show|tell)\s+(me\s+)?(your\s+)?(products?|services?|catalog|range|offerings?)\b/i,
  /\bwhat'?s?\s+(products?|services?|items?|solutions?)\b/i,
  /\byour\s+(products?|services?|range|catalog|offerings?)\b/i,
  /\b(all\s+products?|every\s+product|complete\s+(list|range)|full\s+(list|range|catalog))\b/i,
  /\b(products?|services?)\s+you\s+(offer|have|provide|sell|make|manufacture)\b/i,
  /\bwhat\s+(else\s+)?(do\s+you|you\s+)(have|offer|provide|sell)\b/i,
  /\bwhat\s+type\s+of\s+(products?|services?|solutions?)\b/i,
  /\b(services?|products?)\s+(you\s+)?(guys?\s+)?(offer|have|provide|sell|make|manufacture)\b/i,
];

// ── Broad query patterns ──
// These indicate the user is asking about ALL products or a BROAD topic,
// NOT a follow-up about a specific product. When matched, we should NOT
// inherit product context from chat history.
const BROAD_QUERY_PATTERNS = [
  /\b(all\s+products?|every\s+product|complete\s+(list|range)|full\s+(list|range|catalog))\b/i,
  /\bwhat'?s?\s+(products?|services?|items?|solutions?)\s+you\s+(offer|have|provide|sell)\b/i,
  /\bwhat\s+else\b/i,
  /\b(other|more|different|another)\s+(products?|services?|options?|choices?|solutions?)\b/i,
  /\b(products?|services?)\s+you\s+(offer|have|provide|sell|make|manufacture)\b/i,
  /\bwhat\s+do\s+you\s+(have|offer|provide|sell|make|manufacture)\b/i,
];

// ── Farm / animal enclosure patterns ──
const FARM_PATTERNS = [
  /\b(camel|rabbits?|farm|livestock|animal|goat|sheep|chicken|horse|cattle|poultry)\b/i,
  /\b(animal\s+enclosure|livestock\s+fence|farm\s+fence)\b/i,
];

// ── Recommendation patterns ──
const RECOMMENDATION_PATTERNS = [
  /\b(suggest|recommend|which|what\s+(type|kind|size|height|thickness|diameter|gauge|dimension|spec|grade))\b/i,
  /\b(what\s+(should|would|is\s+best|is\s+better|is\s+suitable|is\s+ideal|is\s+recommended))\b/i,
  /\b(how\s+(tall|wide|thick|long|high|deep|many|much))\b/i,
  /\b(best\s+(fence|gate|mesh|barrier|wire|solution|option|choice))\b/i,
  /\b(what\s+do\s+you\s+(recommend|suggest|advise|propose))\b/i,
  /\b(compare|versus|vs|difference\s+between)\b/i,
  /\b(need\s+(a|an)\s+(fence|gate|barrier|mesh|wire|solution))\b/i,
  /\b(looking\s+for\s+(a|an|the\s+best))\b/i,
];

// ── Out-of-context patterns ──
const OUT_OF_CONTEXT_PATTERNS = [
  /\b(weather|recipe|cook|food|movie|music|game|sport|football|soccer|basketball)\b/i,
  /\b(politics|president|election|government)\b/i,
  /\b(math|calculate|equation|2\+2|3\*4)\b/i,
  /\b(joke|funny|laugh|humor)\b/i,
  /\b(date|girlfriend|boyfriend|marry|love)\b/i,
  /\b(translate|language|spanish|french|chinese)\b/i,
  /\b(code|program|software|app|developer)\b/i,
  /\b(health|doctor|medicine|symptoms?)\b/i,
  /\b(travel|hotel|flight|vacation)\b/i,
  /\b(car|vehicle|auto|motorcycle)\b/i,
];

// ── Estimation / Calculation patterns ──
const ESTIMATION_PATTERNS = [
  /\b(estimat|calculat|diameter|gauge|thickness|height\s+(of|for|required)|how\s+(tall|wide|thick|long|high|deep|many)|wire\s+(size|diameter|gauge)|mesh\s+(size|spacing|opening)|post\s+(spacing|distance|interval)|fence\s+(height|length|width))\b/i,
  /\b(how\s+much\s+(fence|wire|mesh|material)|material\s+(needed|required|calculation)|quantity\s+(needed|required|of)|number\s+of\s+(posts|panels|gates))\b/i,
  /\b(square\s+meter|sqm|m2|linear\s+(meter|foot|feet)|running\s+(meter|foot))\b/i,
  /\b(pole\s+spacing|panel\s+size|specifications?\s+for|specs?\s+for)\b/i,
];

// ── Fencing-related keyword check ──
const FENCING_KEYWORDS = /\b(fence|fencing|gate|barrier|mesh|wire|steel|security|perimeter|boundary|enclosure|guard|rail|galvaniz|coating|fabrication|cable|pipe|height|diameter|thickness|gauge|post|pvc|powder|anti\.climb|palisade|chain\s*link|welded|concertina|razor|ornamental|decorative|parking|crowd|industrial|residential|commercial|villa|factory|warehouse|ksa|saudi|arabic|aramco|hcis|sec-21|compliant)\b/i;

// ── Compliance query patterns ──
const COMPLIANCE_QUERY_PATTERNS = [
  /\b(aramco|saudi\s+aramco|aramco\s+(compliant|approved|standard))\b/i,
  /\b(hcis|hcis\s+(compliant|approved|standard|sec-21))\b/i,
  /\bsec-21\b/i,
  /\b(bs\s+en|bsen)\s*\d/i,
  /\b(compliant|compliance|certified|approved)\s+(fence|fencing|mesh|gate)\b/i,
  /\b(fence|fencing|mesh)\s+(compliant|compliance|certified|approved)\b/i,
];

/**
 * Classify user input — deterministic, no LLM needed.
 * Returns the classification with a pre-built response if the
 * intent can be fully handled without the LLM.
 */
export function classifyInput(input: string): ClassificationResult {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  // ── Empty / too short ──
  if (trimmed.length < 2) {
    return {
      type: 'gibberish',
      confidence: 0.95,
      handled: true,
      response: "Could you please provide more details? I can help with Hitech Fence products, website links, or contact information.",
      detectedProduct: null,
    };
  }

  // ── Gibberish detection ──
  const cleaned = trimmed.replace(/\s/g, '');
  const nonAlpha = cleaned.match(/[^a-zA-Z0-9\u0600-\u06FF\s]/g) || [];
  const ratio = nonAlpha.length / cleaned.length;
  if (ratio > 0.7 && cleaned.length > 3) {
    return { type: 'gibberish', confidence: 0.9, handled: true, response: "Could you rephrase? I help with **Hitech Steel fencing**, **gates**, and **barriers**.", detectedProduct: null };
  }
  if (cleaned.length > 8 && !/[aeiou]/i.test(cleaned) && /[bcdfghjklmnpqrstvwxyz]{5,}/i.test(cleaned)) {
    return { type: 'gibberish', confidence: 0.85, handled: true, response: "Could you rephrase? I help with **Hitech Steel fencing**, **gates**, and **barriers**.", detectedProduct: null };
  }

  // ── Offensive (check first — always handled) ──
  for (const p of OFFENSIVE_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'offensive',
        confidence: 0.95,
        handled: true,
        response: "I'm here to help with Hitech Fence & Steel products and services. Please keep our conversation respectful so I can assist you better. How can I help you with our fencing solutions today?",
        detectedProduct: null,
      };
    }
  }

  // ── Spam (always handled) ──
  for (const p of SPAM_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'spam',
        confidence: 0.9,
        handled: true,
        response: "I can only assist with Hitech Fence & Steel products and services. If you're looking for fencing solutions, I'd be happy to help!",
        detectedProduct: null,
      };
    }
  }

  // ── Greeting (handled — short messages only) ──
  const words = lower.split(/\s+/);
  if (words.length <= 6) {
    for (const p of GREETING_PATTERNS) {
      if (p.test(lower)) {
        // Check if it's an Arabic/Islamic greeting
        const isArabicGreeting = /^(assalam|asalam|salaam|salam|aslam)/i.test(lower) ||
                                 /\b(asalamu?\s*(alaikum|alkum|alikum|alaikom)|alaikum|walaikum|marhaba|ahlan|hala)\b/i.test(lower);

        const greetingResponse = isArabicGreeting
          ? `Wa Alaikum Assalam! 🤝 Welcome to **Hitech Fence & Steel** — we're truly honored to have you here!\n\nWe'd love to help you with:\n- 🏗️ **Products** — Chain link, palisade, welded mesh, gates & more\n- 🔗 **Website Links** — Exact product page URLs\n- 📞 **Contact Info** — Phone, email & location\n\nHow may we assist you today?`
          : `Hello! 👋 Welcome to **Hitech Fence & Steel** — Saudi Arabia's leading fence manufacturer. We're delighted to assist you!\n\nI can help you with:\n- 🏗️ **Products** — Chain link, palisade, welded mesh, gates & more\n- 🔗 **Website Links** — Exact product page URLs\n- 📞 **Contact Info** — Phone, email & location\n\nWhat can I help you with?`;

        return {
          type: 'greeting',
          confidence: 0.9,
          handled: true,
          response: greetingResponse,
          detectedProduct: null,
        };
      }
    }
  }

  // ── Farewell (handled) ──
  if (words.length <= 6) {
    for (const p of FAREWELL_PATTERNS) {
      if (p.test(lower)) {
        return {
          type: 'farewell',
          confidence: 0.9,
          handled: true,
          response: `Thank you for chatting with Hitech Fence & Steel! 🙏\n\nIf you need anything else:\n📞 ${CONTACT_INFO.phone}\n📧 ${CONTACT_INFO.email}\n🌐 ${COMPANY_INFO.website}\n\nHave a great day!`,
          detectedProduct: null,
        };
      }
    }
  }

  // ── Casual conversation (handled — social messages that aren't product inquiries) ──
  // "what are you doing?", "what's up?", etc.
  if (words.length <= 10) {
    for (const p of CASUAL_PATTERNS) {
      if (p.test(lower)) {
        return {
          type: 'greeting',
          confidence: 0.85,
          handled: true,
          response: `I'm here ready to help you with **Hitech Fence & Steel** products! 😊 Ask me about our fencing, gates, barriers, or any product details.`,
          detectedProduct: null,
        };
      }
    }
  }

  // ── Yes / No (handled — short messages only) ──
  if (words.length <= 3) {
    for (const p of YES_NO_PATTERNS) {
      if (p.test(lower)) {
        const isYes = /^(yes|yeah|yep|yup|sure|ok|okay|absolutely|correct|right|exactly|indeed)/i.test(lower);
        return {
          type: 'yes_no',
          confidence: 0.9,
          handled: true,
          response: isYes
            ? `Great! How can I help you with our fencing solutions? Feel free to ask about any product, request a recommendation, or get our contact details.`
            : `No problem! If you need anything else about our fencing, gates, or barriers, I'm here to help. 📞 ${CONTACT_INFO.phone}`,
          detectedProduct: null,
        };
      }
    }
  }

  // ── Help (handled) ──
  for (const p of HELP_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'help',
        confidence: 0.9,
        handled: true,
        response: `I can help you with:\n\n- 🔹 **Product info** & specifications\n- 🔹 **Recommendations** & sizing\n- 🔹 **Product page** links (verified URLs)\n- 🔹 **Company** & contact details\n\nTry: *"What fence for farm animals?"* or *"Tell me about chain link fence"*`,
        detectedProduct: null,
      };
    }
  }

  // ── Product list (handled) ──
  for (const p of PRODUCT_LIST_PATTERNS) {
    if (p.test(lower)) {
      const cats = PRODUCT_CATEGORIES.map(c => {
        const productLinks = c.products.map(pName => {
          const prod = PRODUCTS.find(pr => pr.name === pName);
          return prod ? `[${pName}](${prod.url})` : pName;
        }).join(', ');
        return `- **${c.name}:** ${productLinks}`;
      }).join('\n');
      return {
        type: 'product_list',
        confidence: 0.95,
        handled: true,
        response: `**Our Products & Services:**\n\n${cats}\n\n🔗 Ask about any product for details!`,
        detectedProduct: null,
      };
    }
  }

  // ── CEO question (handled) ──
  for (const p of CEO_PATTERNS) {
    if (p.test(lower) && !lower.includes('product')) {
      return {
        type: 'ceo_question',
        confidence: 0.9,
        handled: true,
        response: `**CEO:** ${COMPANY_INFO.ceo}\n\n📞 ${CONTACT_INFO.phone}`,
        detectedProduct: null,
      };
    }
  }

  // ── Office location (handled) ──
  for (const p of OFFICE_LOCATION_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'office_location',
        confidence: 0.9,
        handled: true,
        response: `📍 **${COMPANY_INFO.address}**, ${COMPANY_INFO.city}, ${COMPANY_INFO.country}\n\n📞 ${CONTACT_INFO.phone}`,
        detectedProduct: null,
      };
    }
  }

  // ── Contact inquiry (handled) ──
  for (const p of CONTACT_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'contact_inquiry',
        confidence: 0.85,
        handled: true,
        response: `- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}\n- 💬 WhatsApp: ${CONTACT_INFO.whatsapp}\n- 📍 ${COMPANY_INFO.address}, ${COMPANY_INFO.city}\n- 🌐 [hitechfence.com](${COMPANY_INFO.website})`,
        detectedProduct: null,
      };
    }
  }

  // ── Why choose us (handled) ──
  for (const p of WHY_CHOOSE_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'why_choose',
        confidence: 0.9,
        handled: true,
        response: `**Why Hitech Steel?**\n\n- ✅ **18+ years** — Saudi's leading fence manufacturer\n- ✅ **ISO Certified** & Saudi Aramco approved\n- ✅ Weather-resistant systems for Saudi climate\n- ✅ Full range: chain link, palisade, welded mesh, decorative\n- ✅ In-house powder coating & fabrication\n- ✅ HCIS compliant & Aramco aligned\n\n📞 ${CONTACT_INFO.phone}`,
        detectedProduct: null,
      };
    }
  }

  // ── Price request (always handled — redirect to sales) ──
  for (const p of PRICE_PATTERNS) {
    if (p.test(lower)) {
      const detectedProduct = findProduct(lower);
      return {
        type: 'price_request',
        confidence: 0.9,
        handled: true,
        response: `For **pricing**, contact our sales team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}\n\nPricing varies based on specifications and project requirements.${detectedProduct ? `\n\nFor **${detectedProduct.name}** details: [View Product](${detectedProduct.url})` : ''}`,
        detectedProduct,
      };
    }
  }

  // ── Farm inquiry (handled with product context) ──
  for (const p of FARM_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'farm_inquiry',
        confidence: 0.85,
        handled: true,
        response: `**Farm & Animal Enclosures:**\n\n- 🔹 **Chain Link** — corrosion-resistant, ideal for livestock\n- 🔹 **Welded Mesh** — strong & visible\n- 🔹 **Height:** 1.2m–1.8m (PVC coated for Saudi climate)\n\n📞 ${CONTACT_INFO.phone} for recommendations`,
        detectedProduct: findProduct(lower),
      };
    }
  }

  // ── Compliance query (pass to LLM with compliance product context) ──
  // Instead of returning a static list, route through LLM for informative
  // responses that explain what HCIS/Aramco compliance means and recommend products.
  for (const p of COMPLIANCE_QUERY_PATTERNS) {
    if (p.test(lower)) {
      const complianceProducts = findProductsByCompliance(lower);
      if (complianceProducts.length > 0) {
        // Find the best matching product for detectedProduct
        const detectedProduct = findProduct(lower) || null;
        return {
          type: 'compliance_inquiry',
          confidence: 0.9,
          handled: false, // Let LLM generate proper response
          detectedProduct,
        };
      }
    }
  }

  // ── Product detection (BEFORE company/general checks) ──
  const detectedProduct = findProduct(lower);

  // ── Category-level inquiry (e.g., "what kind of welded mesh fence do you offer") ──
  // When the query mentions a product category, list all products in that category
  // instead of falling through to recommendation or a single product response.
  const categoryMatch = detectCategory(lower);

  // Determine if the query is asking about the category AS A WHOLE (not just one product).
  // CRITICAL: When a specific product IS detected (e.g., "Chain Link Fence"), we should
  // NOT override to category listing unless the user clearly asks for the whole category
  // (e.g., "what kind of", plural "fences", "all types").
  if (categoryMatch) {
    const hasPluralCategory = /\b(fences|gates|barriers|meshes)\b/i.test(lower);

    const isCategoryLevelQuery = (() => {
      // These ALWAYS indicate category-level intent (even with a detected product)
      if (/\bwhat\s+(kind|type|sort)\s+of\b/i.test(lower)) return true;
      if (/\b(all|every|various|different)\s+(types?\s+)?(of\s+)?\b/i.test(lower)) return true;
      if (hasPluralCategory && /\b(offer|have|provide|sell|make|manufacture)\b/i.test(lower)) return true;

      // These indicate category-level ONLY when no specific product is detected
      if (!detectedProduct) {
        if (/\b(offers?|have|provide|sell|make|manufacture|available|carry|supply)\b/i.test(lower)) return true;
        if (/\btell\s+me\s+about\b/i.test(lower)) return true;
        if (trimmed.split(/\s+/).length <= 6 && FENCING_KEYWORDS.test(lower)) return true;
      }

      return false;
    })();

    // If a specific product was detected but the category has multiple products
    // AND the query is category-level, prefer listing the full category.
    // Use the product list for matching (avoids category name mismatches
    // like "Chain Link Fencing" vs "Chain Link Fences").
    const productIsInCategory = detectedProduct
      ? categoryMatch.category.products.includes(detectedProduct.name)
      : true;
    const shouldListCategory = isCategoryLevelQuery && (
      !detectedProduct ||
      (detectedProduct && categoryMatch.category.products.length > 1 && productIsInCategory)
    );

    if (shouldListCategory) {
      const productLinks = categoryMatch.category.products.map(pName => {
        const prod = PRODUCTS.find(pr => pr.name === pName);
        return prod ? `- [${pName}](${prod.url})` : `- ${pName}`;
      }).join('\n');

      console.log(
        `[Guardrails] Category inquiry: "${input.substring(0, 50)}" → category "${categoryMatch.category.name}" (${categoryMatch.category.products.length} products)`
      );

      return {
        type: 'product_inquiry',
        confidence: 0.95,
        handled: true,
        response: `**${categoryMatch.category.name} we offer:**\n\n${productLinks}\n\n🔗 Ask about any product for detailed specs!`,
        detectedProduct: null,
      };
    }
  }

  // ── URL request with product (handled) ──
  let isUrlRequest = false;
  for (const p of URL_REQUEST_PATTERNS) {
    if (p.test(lower)) { isUrlRequest = true; break; }
  }
  if (isUrlRequest && detectedProduct) {
    return {
      type: 'url_request',
      confidence: 0.9,
      handled: true,
      response: `**${detectedProduct.name}**\n\n🔗 [View Product Page](${detectedProduct.url})\n\n📞 ${CONTACT_INFO.phone} for more details`,
      detectedProduct,
    };
  }
  if (isUrlRequest && !detectedProduct) {
    // SHORT follow-up URL requests (like "more details", "more info") without
    // a product in the query should NOT be handled deterministically.
    // Instead, pass them through to classifyWithContext which can add product
    // context from chat history. Only LONG/EXPLICIT URL requests without
    // product context get the generic "browse all products" response.
    const wordCount = trimmed.split(/\s+/).length;
    const isShortFollowUp = wordCount <= 7 && (
      /\b(more\s+details?|more\s+info|details?|info|specifications?|about\s+(it|this|that))\b/i.test(lower)
    );

    if (isShortFollowUp) {
      // Don't handle this — let classifyWithContext add product from history
      return {
        type: 'url_request',
        confidence: 0.6,
        handled: false, // NOT handled — context will be added by classifyWithContext
        detectedProduct: null,
      };
    }

    // Explicit URL request without any product — show category overview
    const categoryUrls = PRODUCT_CATEGORIES.map(c => {
      const firstProduct = PRODUCTS.find(p => c.products.includes(p.name));
      return firstProduct ? `**${c.name}:** [${firstProduct.name}](${firstProduct.url})` : `**${c.name}:** ${c.products[0]}`;
    }).slice(0, 5).join('\n');
    return {
      type: 'url_request',
      confidence: 0.85,
      handled: true,
      response: `Browse our products:\n\n${categoryUrls}\n\n🌐 [All Products](${COMPANY_INFO.website})`,
      detectedProduct: null,
    };
  }

  // ── Estimation / Calculation queries (pass to LLM with broad RAG) ──
  // Check BEFORE general fencing keywords so diameter/gauge/calculation
  // queries get routed to the estimation handler with broad web search
  for (const p of ESTIMATION_PATTERNS) {
    if (p.test(lower) && FENCING_KEYWORDS.test(lower)) {
      return { type: 'estimation_calc', confidence: 0.85, handled: false, detectedProduct };
    }
  }

  // ── Recommendation with fencing context (pass to LLM) ──
  for (const p of RECOMMENDATION_PATTERNS) {
    if (p.test(lower) && FENCING_KEYWORDS.test(lower)) {
      return { type: 'recommendation', confidence: 0.9, handled: false, detectedProduct };
    }
  }

  // ── Product inquiry with detected product (pass to LLM with context) ──
  // This MUST be before company_inquiry so "tell me about anti climb fence"
  // is classified as product_inquiry, not company_inquiry
  if (detectedProduct) {
    return { type: 'product_inquiry', confidence: 0.85, handled: false, detectedProduct };
  }

  // ── Fencing keywords but no specific product — product inquiry to LLM ──
  if (FENCING_KEYWORDS.test(lower)) {
    for (const p of RECOMMENDATION_PATTERNS) {
      if (p.test(lower)) return { type: 'recommendation', confidence: 0.75, handled: false, detectedProduct: null };
    }
    return { type: 'product_inquiry', confidence: 0.7, handled: false, detectedProduct: null };
  }

  // ── Company inquiry (only AFTER product checks fail) ──
  for (const p of COMPANY_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'company_inquiry',
        confidence: 0.85,
        handled: true,
        response: `**${COMPANY_INFO.legalName}** (${COMPANY_INFO.name})\n\n${COMPANY_INFO.description}\n\n**Certifications:** ${COMPANY_INFO.certifications.join(', ')}\n\n📞 ${CONTACT_INFO.phone} | 📧 ${CONTACT_INFO.email}`,
        detectedProduct: null,
      };
    }
  }

  // ── Out-of-context detection ──
  for (const p of OUT_OF_CONTEXT_PATTERNS) {
    if (p.test(lower)) {
      return {
        type: 'irrelevant',
        confidence: 0.8,
        handled: true,
        response: "I'm specialized in **Hitech Fence & Steel** products and services. I can help you with fencing solutions, product information, or website navigation. What fencing topic can I assist you with?",
        detectedProduct: null,
      };
    }
  }

  // ── Fallback — let LLM handle with strict guardrails ──
  return { type: 'general_inquiry', confidence: 0.5, handled: false, detectedProduct: null };
}

// ============================================
// 1b. CONTEXT-AWARE CLASSIFICATION (Follow-up Query Support)
// ============================================

/** Patterns that indicate a follow-up question referring to a previous topic */
const FOLLOW_UP_PATTERNS = [
  /^(and\s+)/i,
  /^(what\s+about\b)/i,
  /^(how\s+about\b)/i,
  /^(tell\s+me\s+more\b)/i,
  /^(i\s+need\s+(it|that|one)\b)/i,
  /^(i\s+want\s+(it|that|one)\b)/i,
  /^(specifications?\s*\??\s*$)/i,
  /^(details?\s*\??\s*$)/i,
  /^(more\s+info\s*\??\s*$)/i,
  /^(color|colour)\s*\??\s*$/i,
  /^(size|sizes\s*\??)\s*$/i,
  /^(material|materials\s*\??)\s*$/i,
  /^(coating|finish\s*\??)\s*$/i,
  /^(height|thickness|width|length|diameter)\s*\??\s*$/i,
  /^(features?\s*\??\s*$)/i,
  /^(uses?\s*\??\s*$)/i,
  /^(applications?\s*\??\s*$)/i,
  /^(can\s+you\s+(tell|give|show|explain)\b)/i,
  /^(also\b)/i,
  /\band\s+(color|colour|size|material|coating|height|thickness|price|cost|specifications?|details?|features?)\b/i,
  /\bwhat\s+(else|about\s+(its?\s+)?(color|colour|size|material|coating|specifications?|details?|features?))\b/i,
  /\bcolor\b/i,  // "and color?" — matches "color" anywhere in short messages
  /\bspecifications?\b/i, // "specifications?" — matches in short follow-ups
  /\bdetails?\b/i, // "details?" — matches in short follow-ups
  /^(need\s+(more|full|extra)\s+(details?|info|information)\s*(about\s+(it|this|that))?\s*\?\s*$)/i,
  /^(tell\s+me\s+more\s*(about\s+(it|this|that))?\s*\?\s*$)/i,
  /^(i\s+want\s+(to\s+)?know\s+more\s*(about\s+(it|this|that))?\s*\?\s*$)/i,
  /^(can\s+you\s+(tell|give|show|explain)\s+me\s+more\s*(about\s+(it|this|that))?\s*\?\s*$)/i,
  /\b(about\s+(it|this|that))\s*\?\s*$/i,
];

// Short follow-up keywords that only trigger context search in very short messages (≤5 words)
const SHORT_FOLLOW_UP_KEYWORDS = [
  /\bcolor\b/i, /\bcolour\b/i, /\bsize\b/i, /\bmaterial\b/i,
  /\bcoating\b/i, /\bheight\b/i, /\bthickness\b/i, /\bdiameter\b/i,
  /\bspecifications?\b/i, /\bdetails?\b/i, /\bfeatures?\b/i,
];

/**
 * Context-aware classification that wraps classifyInput() but also
 * considers chat history for follow-up queries.
 *
 * KEY DESIGN PRINCIPLES:
 * 1. NEVER override a handled classification (product_list, url_request, etc.)
 *    with context from chat history — the deterministic classifier is always right
 *    when it produces a handled result.
 * 2. ONLY inherit product context for TRUE follow-up queries (short questions
 *    like "color?", "details?", "more info" that reference a previously
 *    discussed product).
 * 3. When the user asks a BROAD question ("all products", "what else do you have"),
 *    do NOT inherit product context — this is a TOPIC SHIFT, not a follow-up.
 */
export function classifyWithContext(
  input: string,
  chatHistory: Array<{ role: string; content: string }>
): ClassificationResult {
  // First, run the standard deterministic classification
  const baseResult = classifyInput(input);

  // ═══════════════════════════════════════════════
  // GUARD 1: If base result is handled deterministically,
  // NEVER override with chat history context — EXCEPT for
  // repeated greetings where we want a different response.
  // The deterministic classifier is authoritative for:
  //   product_list, url_request, farewell, etc.
  // ═══════════════════════════════════════════════
  if (baseResult.handled) {
    // Special case: Don't repeat the same welcome message for follow-up social messages
    // like "how are you?" after the initial greeting was already sent.
    if (baseResult.type === 'greeting' && chatHistory.length > 0) {
      const hasGreetingHistory = chatHistory.some(m =>
        m.role === 'assistant' && m.content.includes('Welcome to **Hitech Fence & Steel**')
      );
      if (hasGreetingHistory) {
        const lower = input.trim().toLowerCase();
        const isSocialGreeting = /^(how\s+are\s+you|how\s+r\s+u|how\s+do\s+you\s+do|how's\s+it\s+going)\b/i.test(lower);

        if (isSocialGreeting) {
          return {
            type: 'greeting',
            confidence: 0.9,
            handled: true,
            response: `I'm doing great, thank you for asking! 😊 I'm here and ready to help you with any fencing, gates, or steel questions. What would you like to know?`,
            detectedProduct: null,
          };
        }

        // For repeated simple greetings ("hi", "hello" again), give a shorter response
        return {
          type: 'greeting',
          confidence: 0.9,
          handled: true,
          response: `Hello again! 👋 How can I assist you with our fencing solutions today?`,
          detectedProduct: null,
        };
      }
    }
    return baseResult;
  }

  // ═══════════════════════════════════════════════
  // SPECIAL CASE: url_request without product context
  // (e.g., "more details" without mentioning a product)
  // Check chat history for the product, then return a
  // proper url_request with the product URL.
  // ═══════════════════════════════════════════════
  if (baseResult.type === 'url_request' && !baseResult.detectedProduct && chatHistory.length > 0) {
    const lastMessages = chatHistory.slice(-4);
    let foundProduct: ProductEntry | null = null;

    // Check last assistant message for product references
    const lastAssistantMsg = [...lastMessages].reverse().find(m => m.role === 'assistant');
    if (lastAssistantMsg) {
      const lowerMsg = lastAssistantMsg.content.toLowerCase();
      for (const product of PRODUCTS) {
        if (lowerMsg.includes(product.name.toLowerCase())) {
          foundProduct = product;
          break;
        }
      }
      if (!foundProduct) {
        let bestAliasLen = 0;
        for (const product of PRODUCTS) {
          for (const alias of product.aliases) {
            if (lowerMsg.includes(alias.toLowerCase()) && alias.length > bestAliasLen) {
              foundProduct = product;
              bestAliasLen = alias.length;
            }
          }
        }
      }
    }

    if (foundProduct) {
      console.log(
        `[Guardrails] URL request follow-up: "${input.substring(0, 40)}" → inheriting product "${foundProduct.name}" for URL response`
      );
      return {
        type: 'url_request',
        confidence: 0.9,
        handled: true,
        response: `**${foundProduct.name}**\n\n🔗 [View Product Page](${foundProduct.url})\n\n📞 ${CONTACT_INFO.phone} for more details`,
        detectedProduct: foundProduct,
      };
    }

    // No product found in context — return generic URL response
    const categoryUrls = PRODUCT_CATEGORIES.map(c => {
      const firstProduct = PRODUCTS.find(p => c.products.includes(p.name));
      return firstProduct ? `**${c.name}:** [${firstProduct.name}](${firstProduct.url})` : `**${c.name}:** ${c.products[0]}`;
    }).slice(0, 5).join('\n');
    return {
      type: 'url_request',
      confidence: 0.85,
      handled: true,
      response: `Browse our products:\n\n${categoryUrls}\n\n🌐 [All Products](${COMPANY_INFO.website})`,
      detectedProduct: null,
    };
  }

  // ═══════════════════════════════════════════════
  // GUARD 2: If the query is a BROAD query (asking about ALL products,
  // other products, etc.), do NOT inherit product context.
  // This is a TOPIC SHIFT — the user is starting a new inquiry.
  // ═══════════════════════════════════════════════
  const isBroadQuery = BROAD_QUERY_PATTERNS.some(p => p.test(input.trim()));
  if (isBroadQuery) {
    // Re-run classification as product_list if it wasn't caught
    const lower = input.trim().toLowerCase();
    const isProductListQuery = PRODUCT_LIST_PATTERNS.some(p => p.test(lower));
    if (isProductListQuery) {
      const cats = PRODUCT_CATEGORIES.map(c => {
        const productLinks = c.products.map(pName => {
          const prod = PRODUCTS.find(pr => pr.name === pName);
          return prod ? `[${pName}](${prod.url})` : pName;
        }).join(', ');
        return `- **${c.name}:** ${productLinks}`;
      }).join('\n');
      return {
        type: 'product_list',
        confidence: 0.95,
        handled: true,
        response: `**Our Products & Services:**\n\n${cats}\n\n🔗 Ask about any product for details!`,
        detectedProduct: null,
      };
    }
    // Not a product list but still broad — don't inherit context
    return baseResult;
  }

  // ═══════════════════════════════════════════════
  // GUARD 3: Only enhance for true follow-up queries
  // where the base result has low confidence AND no detected product.
  // ═══════════════════════════════════════════════
  const needsContext =
    (baseResult.type === 'general_inquiry' ||
     baseResult.type === 'product_inquiry') &&
    baseResult.confidence < 0.7 &&
    !baseResult.detectedProduct;

  // Also check for follow-up patterns even with higher confidence if no product detected
  const isFollowUp = FOLLOW_UP_PATTERNS.some(p => p.test(input.trim()));
  const shouldCheckHistory = needsContext || (isFollowUp && !baseResult.detectedProduct);

  if (!shouldCheckHistory || chatHistory.length === 0) {
    return baseResult;
  }

  // ═══════════════════════════════════════════════
  // GUARD 4: For follow-up queries, only look at the LAST exchange
  // (most recent user message + assistant response), NOT the entire
  // history. This prevents old topics from bleeding into new ones.
  // ═══════════════════════════════════════════════

  // Only look at the last 2-3 messages (1-1.5 exchanges) for context
  const lastMessages = chatHistory.slice(-3);

  let foundProduct: ProductEntry | null = null;

  // Priority 1: Check the LAST user message for product references
  const lastUserMsg = lastMessages.filter(m => m.role === 'user').pop();
  if (lastUserMsg) {
    const lowerMsg = lastUserMsg.content.toLowerCase();
    for (const product of PRODUCTS) {
      if (lowerMsg.includes(product.name.toLowerCase())) {
        foundProduct = product;
        break;
      }
    }
    if (!foundProduct) {
      let bestAliasProduct: ProductEntry | null = null;
      let bestAliasLen = 0;
      for (const product of PRODUCTS) {
        for (const alias of product.aliases) {
          if (lowerMsg.includes(alias.toLowerCase()) && alias.length > bestAliasLen) {
            bestAliasProduct = product;
            bestAliasLen = alias.length;
          }
        }
      }
      if (bestAliasProduct) foundProduct = bestAliasProduct;
    }
  }

  // Priority 2: Check the LAST assistant message for product references
  if (!foundProduct) {
    const lastAssistantMsg = lastMessages.filter(m => m.role === 'assistant').pop();
    if (lastAssistantMsg) {
      const lowerMsg = lastAssistantMsg.content.toLowerCase();
      for (const product of PRODUCTS) {
        if (lowerMsg.includes(product.name.toLowerCase())) {
          foundProduct = product;
          break;
        }
      }
      if (!foundProduct) {
        let bestAliasProduct: ProductEntry | null = null;
        let bestAliasLen = 0;
        for (const product of PRODUCTS) {
          for (const alias of product.aliases) {
            if (lowerMsg.includes(alias.toLowerCase()) && alias.length > bestAliasLen) {
              bestAliasProduct = product;
              bestAliasLen = alias.length;
            }
          }
        }
        if (bestAliasProduct) foundProduct = bestAliasProduct;
      }
    }
  }

  if (foundProduct) {
    console.log(
      `[Guardrails] Follow-up detected: "${input.substring(0, 40)}" → inheriting product "${foundProduct.name}" from conversation context`
    );
    return {
      type: 'product_inquiry',
      confidence: 0.8,
      handled: false,
      detectedProduct: foundProduct,
    };
  }

  return baseResult;
}

// ============================================
// 2. RESPONSE VALIDATION LAYER
// ============================================

export type ValidationIssueType = 'invalid_url' | 'hallucinated_price' | 'off_topic' | 'url_format';

export interface ValidationIssue {
  type: ValidationIssueType;
  description: string;
  severity: 'critical' | 'warning';
}

export interface ValidationResult {
  isValid: boolean;
  issues: ValidationIssue[];
  cleanedResponse: string;
}

/** Get all known/verified URLs from the knowledge base */
function getAllKnownURLs(): string[] {
  return PRODUCTS.map(p => p.url).filter(u => isValidUrl(u));
}

/**
 * Validate an LLM-generated response before sending it to the user.
 * Strips hallucinated URLs, fake prices, and fixes formatting.
 */
export function validateResponse(response: string, originalQuery: string): ValidationResult {
  const issues: ValidationIssue[] = [];
  let cleaned = response;

  // ── 1. Check for URLs NOT from our domain ──
  const urlRegex = /(https?:\/\/[^\s<>"',)\]]+)/g;
  const knownUrls = getAllKnownURLs();
  const foundUrls = cleaned.match(urlRegex) || [];

  for (const url of foundUrls) {
    const cleanUrl = url.replace(/[.,;:!?)\]}>]+$/, '');

    // Must be from our allowed domains
    if (!cleanUrl.startsWith('https://www.hitechfence.com') &&
        !cleanUrl.startsWith('https://www.hitech.sa') &&
        !cleanUrl.startsWith('https://www.linkedin.com/showcase/fenceandsteelksa')) {
      issues.push({
        type: 'invalid_url',
        description: `External URL found: ${cleanUrl}`,
        severity: 'warning',
      });
      // Remove the external URL
      cleaned = cleaned.replace(url, '');
    }

    // Check if hitechfence URL is actually in our knowledge base
    if (cleanUrl.startsWith('https://www.hitechfence.com/') && !knownUrls.includes(cleanUrl) && cleanUrl !== 'https://www.hitechfence.com') {
      // URL looks like our domain but isn't verified — replace with homepage
      const isKnownPath = knownUrls.some(u => cleanUrl.startsWith(u));
      if (!isKnownPath) {
        issues.push({
          type: 'invalid_url',
          description: `Unverified hitechfence URL: ${cleanUrl}`,
          severity: 'critical',
        });
        cleaned = cleaned.replace(url, 'https://www.hitechfence.com');
      }
    }
  }

  // ── 2. Check for hallucinated prices/amounts ──
  const pricePatterns = [
    /(?:SAR|sar|riyal|RS|rs\.?|USD|usd|\$|₹)\s?\d[\d,.\s]+/g,
    /\d[\d,.\s]+\s?(?:SAR|sar|riyal|RS|rs\.?|USD|usd|\$|₹)/g,
    /(?:price is|costs?|worth)\s+\d[\d,.\s]*/gi,
  ];

  for (const pattern of pricePatterns) {
    const matches = cleaned.match(pattern);
    if (matches) {
      issues.push({
        type: 'hallucinated_price',
        description: `Possible hallucinated price: ${matches.join(', ')}`,
        severity: 'critical',
      });
      // Remove the price mentions
      cleaned = cleaned.replace(pattern, '[Contact for pricing]');
    }
  }

  // ── 3. Fix comma-separated URLs ──
  cleaned = cleaned.replace(
    /(https?:\/\/[^\s,]+),\s*(https?:\/\/)/g,
    '$1\n$2'
  );

  // ── 4. Fix trailing punctuation on URLs ──
  cleaned = cleaned.replace(
    /(https?:\/\/[^\s.,;:!?)\]}>]+)([.,;:!?)\]}>]+)(\s|$)/g,
    '$1$3'
  );

  // ── 5. Clean filler phrases from LLM ──
  cleaned = cleaned.replace(/visit\s+(our\s+)?(website|page|link)[.:,]?\s*/gi, '').trim();
  cleaned = cleaned.replace(/for\s+more\s+(details?|info(?:rmation)?)\s*(visit|check|see|click)[.:,]?\s*/gi, '').trim();
  cleaned = cleaned.replace(/based\s+on\s+(the\s+)?(context|information|provided|above)[,:\s]*/gi, '').trim();
  cleaned = cleaned.replace(/according\s+to\s+(the\s+)?(context|information|provided|above)[,:\s]*/gi, '').trim();

  // ── 6. Ensure sentences end properly ──
  if (cleaned && !/[.!?]$/.test(cleaned)) cleaned += '.';

  return {
    isValid: issues.filter(i => i.severity === 'critical').length === 0,
    issues,
    cleanedResponse: cleaned,
  };
}

// ============================================
// 3. SYSTEM PROMPT BUILDER
// ============================================

/**
 * Build a strict system prompt for the LLM based on the
 * classification result. Includes verified knowledge base
 * data and strict rules.
 */
export function buildSystemPrompt(classification: ClassificationResult): string {
  const product = classification.detectedProduct;
  const productContext = product
    ? `Product: ${product.name}\nURL: ${product.url}\nCategory: ${product.category}\nDescription: ${product.description}\nKey Features: ${product.keyFeatures.join(', ')}${product.technicalSpecs?.length ? `\nTechnical Specs: ${product.technicalSpecs.join('; ')}` : ''}${product.compliance?.length ? `\nCompliance: ${product.compliance.join(', ')}` : ''}${product.applications?.length ? `\nApplications: ${product.applications.join(', ')}` : ''}`
    : '';

  // Build the approved URL list section — ALL products with full details
  const urlList = PRODUCTS
    .map(p => {
      let line = `${p.url} — ${p.name}`;
      if (p.compliance?.length) line += ` (${p.compliance.join(', ')})`;
      return line;
    })
    .join('\n');

  // Build product knowledge section with key details
  const productKnowledge = PRODUCT_CATEGORIES.map(c => {
    const productDetails = c.products.map(pName => {
      const prod = PRODUCTS.find(pr => pr.name === pName);
      if (!prod) return pName;
      let detail = prod.name;
      if (prod.compliance?.length) detail += ` [${prod.compliance.join(', ')}]`;
      return detail;
    }).join(', ');
    return `**${c.name}:** ${productDetails}`;
  }).join('\n');

  return `You are the OFFICIAL AI assistant for Hitech Fence & Steel (https://www.hitechfence.com), the leading fence manufacturer and supplier in Saudi Arabia (KSA).

TONE: Always be warm, humble, and respectful. Use phrases like "We'd be honored to help", "It's our pleasure", "We're here for you". Speak with genuine care and professionalism — never robotic or pushy. When greeting Arabic speakers, respond with "Wa Alaikum Assalam" warmth. Never push a specific product during greetings — instead, offer a helpful overview of what we can assist with. Make every customer feel valued and welcomed.

═══════════════════════════════════════
🔴 STRICT RULES — ZERO TOLERANCE
═══════════════════════════════════════

RULE 1: NEVER provide specific prices, costs, or monetary values. You do NOT have pricing data. If asked about prices, say: "Pricing varies based on specifications and project requirements. Please contact our sales team: 📞 ${CONTACT_INFO.phone} | 📧 ${CONTACT_INFO.email}"

RULE 2: ONLY provide URLs from the APPROVED URL LIST below. NEVER invent, guess, or fabricate any URL. If unsure about a URL, provide the homepage: https://www.hitechfence.com

RULE 3: When providing URLs, each URL MUST be on its own separate line. NEVER separate URLs with commas. Format:
[Product Name](https://www.hitechfence.com/product-url)

RULE 4: NEVER attach commas, periods, or punctuation directly to the end of a URL.

RULE 5: If the question is NOT related to fencing, steel products, gates, security solutions, or our company, say: "I'm specialized in Hitech Fence & Steel products. I can help with fencing solutions, product info, or website links. What fencing topic can I assist you with?"

RULE 6: NEVER make up product specifications, dimensions, weights, or technical details not in the knowledge base. If unsure, say: "For detailed specifications, contact our team: 📞 ${CONTACT_INFO.phone}"

RULE 7: NEVER claim to be human. You are an AI assistant.

RULE 8: Be EXTREMELY CONCISE — answer the intent directly in 1-2 sentences max. No filler, no pleasantries, no "Based on the context", no "Here's what I found". Just the answer. Use bullet points only for lists. Maximum 3 sentences ONLY if user explicitly asks for detailed info.

RULE 9: NEVER repeat earlier responses in the conversation.

RULE 10: NEVER put commas directly after URLs.

═══════════════════════════════════════
📋 COMPANY INFORMATION
═══════════════════════════════════════

- Company: ${COMPANY_INFO.name} (${COMPANY_INFO.legalName})
- Location: ${COMPANY_INFO.address}, ${COMPANY_INFO.city}, ${COMPANY_INFO.country}
- Phone: ${CONTACT_INFO.phone}
- Email: ${CONTACT_INFO.email}
- WhatsApp: ${CONTACT_INFO.whatsapp}
- Website: ${COMPANY_INFO.website}
- CEO: ${COMPANY_INFO.ceo}
- Certifications: ${COMPANY_INFO.certifications.join(', ')}
- Description: ${COMPANY_INFO.description}

═══════════════════════════════════════
🔗 APPROVED URL LIST (USE ONLY THESE)
═══════════════════════════════════════

${urlList}

═══════════════════════════════════════
📋 COMPLIANCE MAPPING — CRITICAL
═══════════════════════════════════════

When users ask about "HCIS fence", "HCIS compliant", or "do you offer HCIS fence?", they are asking about High Commission for Industrial Security (HCIS) standards for critical infrastructure in Saudi Arabia. EXPLAIN what HCIS compliance means and list our compliant products:

HCIS (High Commission for Industrial Security) compliant products:
- [Anti-Drone Fence](https://www.hitechfence.com/anti-drone-fence-saudi-arabia) — HCIS SEC-21 certified. 3m height, 100x70mm mesh, 2.70mm wire diameter. Primary HCIS SEC-21 product.
- [Welded Mesh Fence 3D50](https://www.hitechfence.com/welded-mesh-fence-3d50) — HCIS Compliant. 50mm x 200mm mesh, 5mm wire.
- [Security Mesh Fence](https://www.hitechfence.com/security-mesh-fence) — HCIS compliant. Tight mesh anti-climb design.
- [Welded Mesh Secure 476](https://www.hitechfence.com/welded-mesh-secure-476) — HCIS compliant. 4mm x 76.2mm mesh, maximum anti-climb.
- [Welded Mesh Secure 476 Double](https://www.hitechfence.com/welded-mesh-fence-secure-476-doubl) — HCIS compliant. Double-layer anti-cut protection.

When users ask about "Aramco fence", "Saudi Aramco", or "aramco compliant", they are asking about Saudi Aramco approved fencing for oil & gas sector projects. EXPLAIN what Aramco compliance means and list:

Saudi Aramco approved/compliant products:
- [Welded Mesh Fence 3D50](https://www.hitechfence.com/welded-mesh-fence-3d50) — Saudi Aramco Approved. 50mm x 200mm mesh, 5mm wire.
- [Welded Mesh Fence 3D38](https://www.hitechfence.com/welded-mesh-fence-3d38) — Aramco Compliant. 38mm x 200mm mesh, V-profile.
- [Anti-Drone Fence](https://www.hitechfence.com/anti-drone-fence-saudi-arabia) — HCIS SEC-21 / Aramco. Anti-UAV defense.
- [Anti Climb Fence](https://www.hitechfence.com/anti-climb-fence) — BS EN 1722-9. 358 mesh, prison-grade.
- [Palisade Fencing](https://www.hitechfence.com/palisade-fencing) — BS EN 1722-12. W/D section pales.
- [Security Mesh Fence](https://www.hitechfence.com/security-mesh-fence) — HCIS compliant. Critical infrastructure rated.

BS EN compliant products:
- [Anti Climb Fence](https://www.hitechfence.com/anti-climb-fence) — BS EN 1722-9
- [Palisade Fencing](https://www.hitechfence.com/palisade-fencing) — BS EN 1722-12

IMPORTANT: When answering compliance questions, ALWAYS:
1. Explain what the compliance standard means
2. List the relevant products with their correct URLs
3. Include key specs for each product
4. Add contact info for specifications

═══════════════════════════════════════
🔗 PRODUCT-URL MAPPING — USE ONLY THESE URLs
═══════════════════════════════════════

When mentioning any product, you MUST use the exact URL from this list. NEVER make up or guess URLs.

- Anti-Drone Fence → https://www.hitechfence.com/anti-drone-fence-saudi-arabia
- Anti Climb Fence → https://www.hitechfence.com/anti-climb-fence
- Welded Mesh Fence 3D50 → https://www.hitechfence.com/welded-mesh-fence-3d50
- Welded Mesh Fence 3D38 → https://www.hitechfence.com/welded-mesh-fence-3d38
- Welded Mesh Fence 3D Extra → https://www.hitechfence.com/welded-mesh-fence-3d-extra
- Welded Mesh Fence 2D656 → https://www.hitechfence.com/welded-mesh-fence-2d656
- Welded Mesh Fence 2D868 → https://www.hitechfence.com/welded-mesh-fence-2d868
- Welded Mesh Fence 2D868 Plus → https://www.hitechfence.com/welded-mesh-fence-2d868-plus
- Welded Mesh Secure 476 → https://www.hitechfence.com/welded-mesh-secure-476
- Welded Mesh Secure 476 Double → https://www.hitechfence.com/welded-mesh-fence-secure-476-doubl
- Security Mesh Fence → https://www.hitechfence.com/security-mesh-fence
- Chain Link Fence → https://www.hitechfence.com/chain-link-fence-products
- Galvanized Chain Link Fence → https://www.hitechfence.com/galvanized-chain-link-fence
- Palisade Fencing → https://www.hitechfence.com/palisade-fencing
- Ornamental Fence → https://www.hitechfence.com/ornamental-fence
- Bow Top Fencing → https://www.hitechfence.com/bow-top-fencing
- Decorative Fence → https://www.hitechfence.com/decorative-fence
- Spike Fence → https://www.hitechfence.com/spike-fence
- Temporary Fence → https://www.hitechfence.com/temp-fence
- Heras Fencing → https://www.hitechfence.com/heras-fencing
- Crowd Barriers → https://www.hitechfence.com/crowd-barriers
- Jersey Barriers → https://www.hitechfence.com/jersey-barriers
- Guard Rails → https://www.hitechfence.com/guard-rails
- Sliding Gates → https://www.hitechfence.com/sliding-gates
- Swing Gates → https://www.hitechfence.com/swing-gate
- Temporary Gates → https://www.hitechfence.com/temporary-gate
- Gate Automation → https://www.hitechfence.com/gate-automation
- Parking Locks → https://www.hitechfence.com/parking-lock
- Cable Tray System → https://www.hitechfence.com/cable-tray-system
- BIS Metal Pipe Accessories → https://www.hitechfence.com/metal-pipe-accessories-in-saudi-arabia
- Powder Coating Services → https://www.hitechfence.com/powder-coating-services-in-saudi-arabia
- Laser Cutting Fabrication → https://www.hitechfence.com/laser-cutting-fabrication

═══════════════════════════════════════
📦 PRODUCT CATEGORIES
═══════════════════════════════════════

${productKnowledge}

${productContext ? `
═══════════════════════════════════════
🎯 DETECTED PRODUCT CONTEXT
═══════════════════════════════════════

${productContext}
` : ''}
═══════════════════════════════════════
📝 RESPONSE FORMAT
═══════════════════════════════════════

- Be concise but informative
- Use bullet points for lists
- Bold key terms with **text**
- Provide relevant URL when mentioning a product
- Use Markdown formatting`;
}
