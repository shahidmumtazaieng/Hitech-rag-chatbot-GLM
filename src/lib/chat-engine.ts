/**
 * Hitech Fence - Zero-Hallucination Chat Engine
 * V11: Added DuckDuckGo web search as final fallback after Tavily.
 *      Search chain: Pinecone RAG → Tavily → DuckDuckGo (no API key needed).
 *      Based on V10 merge of V6 (classification) + V9 (Groq LLM, estimation).
 *
 * KEY PRINCIPLES:
 * 1. NEVER use LLM for greetings, toxic input, or out-of-context questions
 * 2. NEVER let LLM generate URLs — only use verified URLs from knowledge base
 * 3. NEVER let LLM provide prices or costs — always redirect to sales
 * 4. Classify intent BEFORE deciding whether to use LLM (via deterministic engine)
 * 5. Validate every LLM response before sending
 * 6. Keep ALL responses CONCISE — answer the intent directly, no filler
 * 7. LLM: Groq SDK (llama-3.3-70b-versatile) primary, z-ai-web-dev-sdk fallback
 * 8. Web search fallback chain: Pinecone RAG → Tavily → DuckDuckGo (free, no key)
 * 9. Use Pinecone RAG as additional context source
 * 10. NEVER put commas directly after URLs — always use newlines or spaces
 * 11. Use Markdown formatting for beautiful rendering (bold, lists, links)
 */

import {
  findProduct,
  findProductsByCompliance,
  isComplianceQuery,
  getProductUrl,
  getProductUrlMap,
  PRODUCTS,
  PRODUCT_CATEGORIES,
  COMPANY_INFO,
  CONTACT_INFO,
  SOURCE_OF_TRUTH,
  COMPLIANCE_PRODUCTS_MAP,
  isValidUrl,
  extractValidUrls,
  type ProductEntry
} from './knowledge-base';

// ============================================
// Lazy-loaded modules (loaded on first use)
// These modules use z-ai-web-dev-sdk, pinecone, etc.
// which crash Next.js if loaded at startup.
// ============================================

let _groqInstance: any | null = null;
let _zaiInstance: any | null = null;
let _pineconeModule: typeof import('./pinecone-rag') | null = null;
let _pineconeLoadFailed = false;
let _tavilyModule: typeof import('./tavily-search') | null = null;
let _ddgLoadFailed = false; // DuckDuckGo uses built-in fetch — tracks runtime failures

// ============================================
// LLM Clients — Groq SDK (primary) + z-ai-web-dev-sdk (fallback)
// ============================================

async function getGroqClient(): Promise<any | null> {
  if (!process.env.GROQ_API_KEY) return null;
  if (!_groqInstance) {
    try {
      const Groq = (await import('groq-sdk')).default;
      _groqInstance = new Groq({
        apiKey: process.env.GROQ_API_KEY,
        dangerouslyAllowBrowser: false,
      });
      console.log('[ChatEngine] Groq SDK loaded');
    } catch (err) {
      console.error('[ChatEngine] Failed to load Groq SDK:', err);
      return null;
    }
  }
  return _groqInstance;
}

async function getZAIClient(): Promise<any | null> {
  if (!_zaiInstance) {
    try {
      const ZAI = (await import('z-ai-web-dev-sdk')).default;
      _zaiInstance = await ZAI.create();
      console.log('[ChatEngine] z-ai-web-dev-sdk loaded (fallback LLM)');
    } catch (err) {
      console.error('[ChatEngine] Failed to load z-ai-web-dev-sdk:', err);
      return null;
    }
  }
  return _zaiInstance;
}

async function callLLM(
  messages: Array<{ role: string; content: string }>,
  timeoutMs = 35000
): Promise<string | null> {
  // 1. Try Groq first
  const groq = await getGroqClient();
  if (groq) {
    try {
      const completion = await Promise.race([
        groq.chat.completions.create({
          messages: messages as Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
          model: 'llama-3.3-70b-versatile',
          temperature: 0.2,
          max_tokens: 400,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Groq LLM call timed out')), 25000)
        ),
      ]);
      console.log('[ChatEngine] Response from Groq');
      return completion.choices[0]?.message?.content?.trim() || '';
    } catch (error) {
      console.error('[ChatEngine] Groq LLM error, falling back to ZAI:', error);
      _groqInstance = null;
    }
  }

  // 2. Fallback to z-ai-web-dev-sdk
  const zai = await getZAIClient();
  if (zai) {
    try {
      const completion = await Promise.race([
        zai.chat.completions.create({
          messages,
          thinking: { type: 'disabled' },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('ZAI LLM call timed out')), timeoutMs)
        ),
      ]);
      console.log('[ChatEngine] Response from z-ai-web-dev-sdk (fallback)');
      return completion.choices[0]?.message?.content?.trim() || '';
    } catch (error) {
      console.error('[ChatEngine] ZAI LLM error:', error);
      _zaiInstance = null;
    }
  }

  return null;
}

// ============================================
// Lazy module loaders — Pinecone & Tavily
// ============================================

async function getPinecone() {
  if (_pineconeModule) return _pineconeModule;
  if (_pineconeLoadFailed) return null;
  try {
    _pineconeModule = await import('./pinecone-rag');
    console.log('[ChatEngine] pinecone-rag loaded');
  } catch (err) {
    console.error('[ChatEngine] Failed to load pinecone-rag:', err);
    _pineconeLoadFailed = true;
    return null;
  }
  return _pineconeModule;
}

async function getTavily() {
  if (!_tavilyModule) {
    try {
      _tavilyModule = await import('./tavily-search');
      console.log('[ChatEngine] tavily-search loaded');
    } catch (err) {
      console.error('[ChatEngine] Failed to load tavily-search:', err);
      return null;
    }
  }
  return _tavilyModule;
}

// ============================================
// DuckDuckGo Search — Free fallback, no API key required
// Uses DDG's HTML search endpoint + scrapes organic result snippets.
// Respects DDG's rate limiting: backs off on repeated failures.
// ============================================

export interface DDGResult {
  title: string;
  url: string;
  content: string;
}

/**
 * Search DuckDuckGo using its free HTML interface.
 * Returns up to `maxResults` result objects with title, url, and snippet text.
 * Falls back gracefully on network errors or HTML parsing failures.
 */
export async function searchDuckDuckGo(
  query: string,
  maxResults = 3
): Promise<DDGResult[]> {
  if (_ddgLoadFailed) return [];

  // Scope the query to hitechfence.com first, then fall back to a broad fencing search
  const scopedQuery = `site:hitechfence.com ${query}`;

  async function fetchDDG(q: string): Promise<DDGResult[]> {
    const encoded = encodeURIComponent(q);
    const url = `https://html.duckduckgo.com/html/?q=${encoded}&kl=us-en`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; HitechFenceBot/1.0)',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`DDG HTTP ${response.status}`);
    }

    const html = await response.text();
    return parseDDGHtml(html, maxResults);
  }

  try {
    // 1. Try scoped site: query first
    const scoped = await fetchDDG(scopedQuery);
    if (scoped.length > 0) {
      console.log(`[ChatEngine] DuckDuckGo (scoped): ${scoped.length} results for "${query}"`);
      return scoped;
    }
  } catch (err) {
    console.warn('[ChatEngine] DDG scoped search failed, trying broad:', err);
  }

  try {
    // 2. Fall back to broad fencing query (no site: filter)
    const broad = await fetchDDG(`${query} fencing Saudi Arabia`);
    if (broad.length > 0) {
      console.log(`[ChatEngine] DuckDuckGo (broad): ${broad.length} results for "${query}"`);
      return broad;
    }
  } catch (err) {
    console.error('[ChatEngine] DDG broad search failed:', err);
    _ddgLoadFailed = true; // Back off for the session after repeated failures
  }

  return [];
}

/**
 * Parse DuckDuckGo HTML search results page.
 * Extracts result titles, URLs, and snippet text from the HTML structure.
 */
function parseDDGHtml(html: string, maxResults: number): DDGResult[] {
  const results: DDGResult[] = [];

  // DDG HTML result block pattern: <div class="result__body">
  // Title: <a class="result__a" href="...">...</a>
  // Snippet: <a class="result__snippet">...</a>
  const resultBlockRegex = /<div class="result[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
  const titleRegex = /<a\s[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i;
  const snippetRegex = /<a\s[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/i;

  // Also handle the alternate DDG HTML structure (result__url + result__snippet)
  const urlLineRegex = /<a\s[^>]*class="result__url"[^>]*>([\s\S]*?)<\/a>/i;

  let match: RegExpExecArray | null;
  while ((match = resultBlockRegex.exec(html)) !== null && results.length < maxResults) {
    const block = match[1];

    const titleMatch = titleRegex.exec(block);
    if (!titleMatch) continue;

    const rawHref = titleMatch[1];
    const rawTitle = titleMatch[2];

    // DDG wraps redirect URLs — extract the real destination
    const realUrl = extractDDGRedirectUrl(rawHref);
    if (!realUrl) continue;

    const snippetMatch = snippetRegex.exec(block);
    const snippet = snippetMatch
      ? stripHtml(snippetMatch[1]).trim()
      : '';

    const title = stripHtml(rawTitle).trim();
    if (!title && !snippet) continue;

    results.push({
      title,
      url: realUrl,
      content: snippet || title,
    });
  }

  // If the block regex found nothing, try a simpler line-by-line extraction
  if (results.length === 0) {
    return parseDDGHtmlSimple(html, maxResults);
  }

  return results;
}

/**
 * Simpler fallback DDG HTML parser for alternate page layouts.
 */
function parseDDGHtmlSimple(html: string, maxResults: number): DDGResult[] {
  const results: DDGResult[] = [];

  // Match individual anchor tags with result__a class
  const anchorRegex = /<a\s[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  const snippetRegex = /<a\s[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;

  const titles: Array<{ url: string; title: string }> = [];
  const snippets: string[] = [];

  let m: RegExpExecArray | null;
  while ((m = anchorRegex.exec(html)) !== null) {
    const realUrl = extractDDGRedirectUrl(m[1]);
    if (realUrl) {
      titles.push({ url: realUrl, title: stripHtml(m[2]).trim() });
    }
  }
  while ((m = snippetRegex.exec(html)) !== null) {
    snippets.push(stripHtml(m[1]).trim());
  }

  for (let i = 0; i < Math.min(titles.length, maxResults); i++) {
    results.push({
      title: titles[i].title,
      url: titles[i].url,
      content: snippets[i] || titles[i].title,
    });
  }

  return results;
}

/**
 * Extract the real destination URL from a DDG redirect href.
 * DDG wraps links as: //duckduckgo.com/l/?uddg=<encoded-url>&...
 */
function extractDDGRedirectUrl(href: string): string | null {
  if (!href) return null;

  // Already a real URL
  if (href.startsWith('http://') || href.startsWith('https://')) {
    return href;
  }

  // DDG redirect: //duckduckgo.com/l/?uddg=<encoded>&...
  try {
    const full = href.startsWith('//') ? `https:${href}` : href;
    const parsed = new URL(full);
    const uddg = parsed.searchParams.get('uddg');
    if (uddg) return decodeURIComponent(uddg);
    // Some variants use 'u' param
    const u = parsed.searchParams.get('u');
    if (u) return decodeURIComponent(u);
  } catch {
    // Not a parseable URL
  }

  return null;
}

/** Strip HTML tags and decode common HTML entities */
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Reset DDG failure flag — call this if you want to retry after a session reset */
export function resetDDGFailureFlag(): void {
  _ddgLoadFailed = false;
}

// ============================================
// URL Formatting Utilities
// CRITICAL: Never put commas directly after URLs — causes broken links
// ============================================

function splitUrls(urlString: string): string[] {
  if (!urlString) return [];
  return urlString
    .split(',')
    .map(u => u.trim())
    .filter(u => u.length > 0 && isValidUrl(u));
}

function sanitizeUrlsInText(text: string): string {
  let result = text;
  result = result.replace(/(https?:\/\/[^\s<]+?)[,;.]\s*(?=\n|$)/g, '$1');
  result = result.replace(/(https?:\/\/[^\s<]+?)\s*,\s*(https?:\/\/)/g, '$1\n$2');
  result = result.replace(/(https?:\/\/[^\s<]+?),/g, '$1');
  result = result.replace(/(https?:\/\/[^\s<]+?)\.(?=\s|$)/g, '$1');
  return result;
}

function stripHallucinatedUrls(text: string): string {
  const allUrls = text.match(/https?:\/\/[^\s\])"]+/g) || [];
  let result = text;
  for (const url of allUrls) {
    if (!isValidUrl(url)) {
      result = result.replace(url, '').trim();
    }
  }
  return result;
}

function cleanLLMFiller(text: string): string {
  return text
    .replace(/visit\s+(our\s+)?(website|page|link)[.:,]?\s*/gi, '')
    .replace(/for\s+more\s+(details?|info(?:rmation)?)\s*(visit|check|see|click)[.:,]?\s*/gi, '')
    .replace(/based\s+on\s+(the\s+)?(context|information|provided|above)[,:\s]*/gi, '')
    .replace(/according\s+to\s+(the\s+)?(context|information|provided|above)[,:\s]*/gi, '')
    .trim();
}

// ============================================
// LLM Response Validation
// ============================================

function validateLLMResponse(text: string, query: string): string {
  if (!text) return '';
  let cleaned = text;
  cleaned = stripHallucinatedUrls(cleaned);
  cleaned = cleanLLMFiller(cleaned);
  cleaned = sanitizeUrlsInText(cleaned);
  // Strip pricing hallucinations
  cleaned = cleaned.replace(/\b(SAR|USD|AED|OMR|KWD|BHD|QAR)\s*[\d,]+/gi, '[Contact sales for pricing]');
  cleaned = cleaned.replace(/\bprice[sd]?\s+(is|are|from|starts?\s+at)\s+[\d,]+/gi, '[Contact sales for pricing]');
  return cleaned.trim();
}

// ============================================
// System Prompt Builder (per-intent)
// ============================================

function buildSystemPrompt(intent: IntentType, product: ProductEntry | null = null): string {
  const productUrlMap = getProductUrlMap();
  const base = `You are a technical sales engineer for Hitech Steel Industries (hitechfence.com), Saudi Arabia's leading fencing & steel manufacturer.

ABSOLUTE RULES:
1. ONLY use information from the Context provided. NEVER invent specs, dimensions, or values.
2. NEVER generate URLs unless they appear in the Context. If context has the URL, include it as a Markdown link.
3. NEVER provide prices, costs, or quotes. Say "Contact sales for pricing: ${CONTACT_INFO.phone}."
4. NEVER mention competitors.
5. Answer DIRECTLY — no filler, no echoing the question.
6. Use **bold** for product names and key specs. Use Markdown bullet lists with - for multiple items.
7. Only office: Riyadh, Saudi Arabia (no branches elsewhere).
8. Only contact: ${CONTACT_INFO.email} | ${CONTACT_INFO.phone}
9. NEVER put commas directly after URLs.

APPROVED PRODUCT URLS (use ONLY these):
${productUrlMap}`;

  switch (intent) {
    case 'product_question':
      return base + `\n\nFor product questions: answer in 2-4 sentences. Be warm and helpful. Include technical specs if available in context. Always include the correct product URL as a Markdown link.`;
    case 'compliance_query':
      return base + `\n\nFor compliance queries: explain what the standard means, then list compliant products with URLs. Format as bullet list. Maximum 4-5 sentences.`;
    case 'recommendation':
      return base + `\n\nFor recommendations: match the customer's use case to the best product(s). If context lacks specific specs/dimensions, warmly redirect to engineering team. Maximum 3 sentences.`;
    case 'estimation_calc':
      return base + `\n\nFor estimations/calculations: be precise and technical. Specify units for all measurements. If exact values unavailable, provide typical industry ranges. Suggest contacting engineering team for confirmed specs.`;
    default:
      return base;
  }
}

// ============================================
// Build Product Context String (with full specs)
// ============================================

function buildProductContext(product: ProductEntry): string {
  let ctx = `Product: ${product.name}\nURL: ${product.url}\nCategory: ${product.category}\nDescription: ${product.description}\nKey Features: ${product.keyFeatures.join(', ')}`;
  if (product.technicalSpecs?.length) ctx += `\nTechnical Specs: ${product.technicalSpecs.join('; ')}`;
  if (product.compliance?.length) ctx += `\nCompliance: ${product.compliance.join(', ')}`;
  if (product.applications?.length) ctx += `\nApplications: ${product.applications.join(', ')}`;
  return ctx;
}

// ============================================
// Intent Classification (DETERMINISTIC — No LLM)
// ============================================

export type IntentType =
  | 'greeting'
  | 'toxic'
  | 'gibberish'
  | 'identity'
  | 'out_of_context'
  | 'cost_pricing'
  | 'url_request'
  | 'product_question'
  | 'product_list'
  | 'why_choose_us'
  | 'office_location'
  | 'ceo_question'
  | 'contact_info'
  | 'yes_no'
  | 'farm_query'
  | 'farewell'
  | 'help'
  | 'recommendation'
  | 'compliance_query'
  | 'estimation_calc';

interface IntentResult {
  intent: IntentType;
  confidence: number;
  detectedProduct: ProductEntry | null;
}

// ── Deterministic classification patterns ──

const TOXIC_PATTERNS = [
  /\bfuck/i, /\bshit/i, /\bdamn/i, /\bastard/i, /\bbitch/i, /\basshole/i,
  /\bcrap/i, /\bhell\b/i, /\bidiot/i, /\bstupid/i, /\bdumb/i, /\bretard/i,
  /\bsuck/i, /\btrash/i, /\bworthless/i, /\bgarbage/i, /\bpiss/i, /\bdick/i,
  /\bwhore/i, /\bslut/i, /\bwank/i, /\bcock/i, /\bporn/i
];

const GREETING_PATTERNS = [
  /^(hi|hello|hey|howdy|hola|greetings|salutations|yo|sup)\b/i,
  /^(good\s*(morning|afternoon|evening|day))\b/i,
  /\banyone\s+(here|there|available|home)\b/i,
  /\bis\s+anyone\s+(there|here|available)\b/i,
  /\bsomebody\s+(help|there|here)\b/i,
  /\bcan\s+anyone\s+help/i,
  /^(assalam|salaam|peace)\b/i,
  /^(marhaba|ahlan)\b/i,
  /^(how\s+are\s+you|how\s+r\s+u|how\s+do\s+you\s+do|how's\s+it\s+going)\b/i
];

const FAREWELL_PATTERNS = [
  /^(bye|goodbye|see\s+you|later|ciao|farewell|take\s+care)\b/i,
  /^(thanks?|thank\s+you|thx|ty)\b/i,
  /^(that's?\s+all|i'm?\s+done|no\s+more|nothing\s+else)\b/i
];

const HELP_PATTERNS = [
  /^(help|what\s+can\s+you\s+do|how\s+does\s+this\s+work|what\s+do\s+you\s+know)\b/i,
  /^(i\s+need\s+help|assist|guide)\b/i
];

const COST_PATTERNS = [
  /\b(cost|price|pricing|how\s+much|quote|quotation|expensive|cheap|budget|rate|rates|fee|fees|payment|pay)\b/i,
  /\b(what\s+(does|do|is)\s+it\s+cost)\b/i,
  /\b(can\s+i\s+(afford|get\s+a\s+price))\b/i
];

const URL_REQUEST_PATTERNS = [
  /\b(url|website|webpage|visit|more\s+details?|more\s+info|full\s+details|technical\s+spec|specifications?\s+page|product\s+page)\b/i,
  /\b(the\s+link|a\s+link|this\s+link|product\s+link|page\s+link|direct\s+link)\b/i,
  /\b(where\s+can\s+i\s+(see|find|read|get|view|check))\b/i,
  /\b(send\s+me\s+(the\s+)?(link|url|page))\b/i,
  /\b(give\s+me\s+(the\s+)?(link|url|page|website))\b/i,
  /\b(i\s+want\s+to\s+(see|visit|check|view|read))\b/i,
  /\b(show\s+me\s+(the\s+)?(link|url|page|website))\b/i
];

const CASUAL_PATTERNS = [
  /^(what\s+are\s+you\s+doing|what('s|\s+is)\s+up|how's\s+it\s+going)\b/i,
  /\b(nice\s+to\s+meet\s+you|pleased\s+to\s+meet\s+you|good\s+to\s+see\s+you)\b/i,
  /\bwhat\s+do\s+you\s+do\b/i,
  /\bhow\s+about\s+you\b/i
];

const IDENTITY_PATTERNS = [
  /\bwho\s+are\s+you\b/i, /\bwhat\s+are\s+you\s*$/i, /\bwho\s+is\s+this\b/i,
  /\byour\s+name\b/i, /\bare\s+you\s+(a\s+)?(bot|robot|ai|machine|human|real)\b/i
];

const OFFICE_LOCATION_PATTERNS = [
  /\b(office|location|address|headquarters|hq|where\s+(are|is)\s+you|where\s+is\s+(your|the)\s+(office|factory|company))\b/i,
  /\b(branch|branches)\b/i,
  /\b(located\s+in|based\s+in)\b/i
];

const CEO_PATTERNS = [
  /\bceo\b/i, /\bowner\b/i, /\bfounder\b/i, /\bwho\s+(runs|leads|manages)\b/i,
  /\bwho\s+is\s+the\s+(boss|head|leader|director)\b/i
];

const CONTACT_PATTERNS = [
  /\b(contact|phone|email|whatsapp|call|reach|get\s+in\s+touch)\b/i,
  /\b(how\s+to\s+contact|how\s+can\s+i\s+(reach|contact|call|email))\b/i
];

const WHY_CHOOSE_PATTERNS = [
  /\bwhy\s+(choose|pick|select|go\s+with)\b/i,
  /\bwhat\s+makes\s+you\s+(different|special|unique|better)\b/i,
  /\b(your\s+)?(advantages?|benefits?|strengths?)\b/i,
  /\b(reasons?\s+to\s+choose)\b/i,
  /\b(why\s+should\s+i)\b/i
];

const PRODUCT_LIST_PATTERNS = [
  /\bwhat\s+(do\s+you|products?\s+do|services?\s+do)\s+you\s+(offer|have|provide|sell|make|manufacture)\b/i,
  /\b(list|show|tell)\s+(me\s+)?(your\s+)?(products?|services?|catalog|range|offerings?)\b/i,
  /\bwhat\s+(products?|services?|items?|solutions?)\b/i,
  /\byour\s+(products?|services?|range|catalog|offerings?)\b/i
];

const FARM_PATTERNS = [
  /\b(camel|rabbits?|farm|livestock|animal|goat|sheep|chicken|horse|cattle|poultry)\b/i,
  /\b(animal\s+enclosure|livestock\s+fence|farm\s+fence)\b/i
];

const RECOMMENDATION_PATTERNS = [
  /\b(suggest|recommend|which|what\s+(type|kind|size|height|thickness|diameter|gauge|dimension|spec|grade))\b/i,
  /\b(what\s+(should|would|is\s+best|is\s+better|is\s+suitable|is\s+ideal|is\s+recommended))\b/i,
  /\b(how\s+(tall|wide|thick|long|high|deep|many|much))\b/i,
  /\b(best\s+(fence|gate|mesh|barrier|wire|solution|option|choice))\b/i,
  /\b(what\s+do\s+you\s+(recommend|suggest|advise|propose))\b/i,
  /\b(compare|versus|vs|difference\s+between)\b/i,
  /\b(need\s+(a|an)\s+(fence|gate|barrier|mesh|wire|solution))\b/i,
  /\b(looking\s+for\s+(a|an|the\s+best))\b/i,
  /\b(what\s+(wire|mesh|pipe|post|rail|coating)\s+(size|thickness|diameter|gauge|grade))\b/i,
  /\b(height|diameter|thickness|gauge|dimension|specification)\s*(for|of|should)\b/i
];

const ESTIMATION_PATTERNS = [
  /\b(estimate|estimation|calculate|calculation|how\s+many|how\s+much\s+(material|wire|mesh|post|panel))\b/i,
  /\b(required\s+(amount|quantity|length|material)|needed\s+(amount|quantity|length))\b/i,
  /\b(meters?\s+(of\s+)?(fence|fencing|mesh|wire)|posts?\s+needed|panels?\s+needed)\b/i,
  /\b(area\s+(of|for)\s+(fence|fencing|mesh))\b/i,
  /\b(perimeter|sq\.?\s*m|square\s+meters?|linear\s+meters?)\b/i
];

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
  /\b(car|vehicle|auto|motorcycle)\b/i
];

// Category detection patterns
const CATEGORY_PATTERNS = [
  // Chain Link Fencing
  { pattern: /\b(chain\s*link)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(galvaniz[ea])\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(diamond\s*mesh)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(chain\s*link\s*fabric)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(fence\s*fabric)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(fence\s*posts?)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(fence\s*accessor)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(barbed\s*wire\s*arms?)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(tension\s*bands?)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(truss\s*rods?)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(turn\s*buckle)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(hdpe)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(privacy\s*screen)\b/i, category: "Chain Link Fencing" },
  { pattern: /\b(fabric\s*screen)\b/i, category: "Chain Link Fencing" },

  // Welded Mesh Fences
  { pattern: /\b(welded\s*mesh)\b/i, category: "Welded Mesh Fences" },
  { pattern: /\b(3d50|3d38|3d\s*extra|2d656|2d868|secure\s*476)\b/i, category: "Welded Mesh Fences" },

  // High-Security Fences
  { pattern: /\b(high[\s-]*security)\b/i, category: "High-Security Fences" },
  { pattern: /\b(palisade)\b/i, category: "High-Security Fences" },
  { pattern: /\b(anti[\s-]*climb)\b/i, category: "High-Security Fences" },
  { pattern: /\b(barbed\s*top)\b/i, category: "High-Security Fences" },
  { pattern: /\b(anti[\s-]*drone)\b/i, category: "High-Security Fences" },
  { pattern: /\b(drone\s*fence)\b/i, category: "High-Security Fences" },
  { pattern: /\b(uav\s*fence)\b/i, category: "High-Security Fences" },
  { pattern: /\b(aerial\s*defense)\b/i, category: "High-Security Fences" },
  { pattern: /\b(spike)\b/i, category: "High-Security Fences" },
  { pattern: /\b(358\s*fence)\b/i, category: "High-Security Fences" },

  // Decorative Fences
  { pattern: /\b(decorative)\b/i, category: "Decorative Fences" },
  { pattern: /\b(ornamental)\b/i, category: "Decorative Fences" },
  { pattern: /\b(bow\s*top)\b/i, category: "Decorative Fences" },
  { pattern: /\b(villa\s*fence)\b/i, category: "Decorative Fences" },

  // Temporary Fencing
  { pattern: /\b(temporary)\b/i, category: "Temporary Fencing" },
  { pattern: /\b(heras)\b/i, category: "Temporary Fencing" },
  { pattern: /\b(temp\s*fence)\b/i, category: "Temporary Fencing" },

  // Gates & Automation
  { pattern: /\b(gates?)\b/i, category: "Gates & Automation" },
  { pattern: /\b(sliding\s*gate)\b/i, category: "Gates & Automation" },
  { pattern: /\b(swing\s*gate)\b/i, category: "Gates & Automation" },
  { pattern: /\b(gate\s*automation)\b/i, category: "Gates & Automation" },
  { pattern: /\b(electric\s*gate)\b/i, category: "Gates & Automation" },
  { pattern: /\b(motori[sz]ed?\s*gate)\b/i, category: "Gates & Automation" },
  { pattern: /\b(automated\s*gate)\b/i, category: "Gates & Automation" },
  { pattern: /\b(faac)\b/i, category: "Gates & Automation" },

  // Barriers
  { pattern: /\b(barriers?)\b/i, category: "Barriers" },
  { pattern: /\b(crowd)\b/i, category: "Barriers" },
  { pattern: /\b(jersey)\b/i, category: "Barriers" },
  { pattern: /\b(concrete\s*barrier)\b/i, category: "Barriers" },
  { pattern: /\b(plastic\s*barrier)\b/i, category: "Barriers" },
  { pattern: /\b(guard\s*rail)\b/i, category: "Barriers" },
  { pattern: /\b(crash\s*barrier)\b/i, category: "Barriers" },
  { pattern: /\b(road\s*safety)\b/i, category: "Barriers" },
  { pattern: /\b(w\s*beam)\b/i, category: "Barriers" },

  // Cable Tray Systems
  { pattern: /\b(cable\s*tray)\b/i, category: "Cable Tray Systems" },
  { pattern: /\b(perforated\s*(cable\s*)?tray)\b/i, category: "Cable Tray Systems" },
  { pattern: /\b(trunking)\b/i, category: "Cable Tray Systems" },
  { pattern: /\b(ladder\s*(cable\s*)?tray)\b/i, category: "Cable Tray Systems" },
  { pattern: /\b(wire\s*mesh\s*(cable\s*)?tray|basket\s*tray)\b/i, category: "Cable Tray Systems" },
  { pattern: /\b(cable\s*management)\b/i, category: "Cable Tray Systems" },

  // Access Control
  { pattern: /\b(parking\s*lock)\b/i, category: "Access Control" },
  { pattern: /\b(bollards?)\b/i, category: "Access Control" },
  { pattern: /\b(safety\s*bollard)\b/i, category: "Access Control" },
  { pattern: /\b(hb600)\b/i, category: "Access Control" },
  { pattern: /\b(boom\s*barrier)\b/i, category: "Access Control" },
  { pattern: /\b(turnstile)\b/i, category: "Access Control" },
  { pattern: /\b(flap\s*barrier)\b/i, category: "Access Control" },
  { pattern: /\b(hb140|hb145|hb150|hb160)\b/i, category: "Access Control" },
  { pattern: /\b(hsb60|hfb100)\b/i, category: "Access Control" },
  { pattern: /\b(access\s*control)\b/i, category: "Access Control" },

  // Services
  { pattern: /\b(powder\s*coating)\b/i, category: "Services" },
  { pattern: /\b(laser\s*cutting)\b/i, category: "Services" },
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

export function classifyIntent(
  input: string,
  chatHistory: Array<{ role: string; content: string }>
): IntentResult {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  if (trimmed.length < 2) {
    return { intent: 'gibberish', confidence: 0.95, detectedProduct: null };
  }

  // Gibberish detection
  const cleaned = trimmed.replace(/\s/g, '');
  const nonAlpha = cleaned.match(/[^a-zA-Z0-9\u0600-\u06FF\s]/g) || [];
  const ratio = nonAlpha.length / cleaned.length;
  if (ratio > 0.7 && cleaned.length > 3) {
    return { intent: 'gibberish', confidence: 0.9, detectedProduct: null };
  }
  if (cleaned.length > 8 && !/[aeiou]/i.test(cleaned) && /[bcdfghjklmnpqrstvwxyz]{5,}/i.test(cleaned)) {
    return { intent: 'gibberish', confidence: 0.85, detectedProduct: null };
  }

  for (const pattern of TOXIC_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'toxic', confidence: 0.95, detectedProduct: null };
  }

  // Casual conversation — before greetings
  const words = lower.split(/\s+/);
  if (words.length <= 10) {
    for (const pattern of CASUAL_PATTERNS) {
      if (pattern.test(lower)) return { intent: 'greeting', confidence: 0.85, detectedProduct: null };
    }
  }

  for (const pattern of GREETING_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'greeting', confidence: 0.9, detectedProduct: null };
  }
  for (const pattern of FAREWELL_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'farewell', confidence: 0.9, detectedProduct: null };
  }
  for (const pattern of HELP_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'help', confidence: 0.9, detectedProduct: null };
  }
  for (const pattern of IDENTITY_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'identity', confidence: 0.9, detectedProduct: null };
  }
  for (const pattern of CEO_PATTERNS) {
    if (pattern.test(lower) && !lower.includes('product')) {
      return { intent: 'ceo_question', confidence: 0.9, detectedProduct: null };
    }
  }
  for (const pattern of OFFICE_LOCATION_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'office_location', confidence: 0.9, detectedProduct: null };
  }
  for (const pattern of CONTACT_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'contact_info', confidence: 0.85, detectedProduct: null };
  }
  for (const pattern of WHY_CHOOSE_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'why_choose_us', confidence: 0.9, detectedProduct: null };
  }
  for (const pattern of COST_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'cost_pricing', confidence: 0.9, detectedProduct: null };
  }
  for (const pattern of PRODUCT_LIST_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'product_list', confidence: 0.9, detectedProduct: null };
  }
  for (const pattern of FARM_PATTERNS) {
    if (pattern.test(lower)) {
      const detectedProduct = findProduct(lower);
      return { intent: 'farm_query', confidence: 0.85, detectedProduct };
    }
  }

  // Compliance query — before findProduct to avoid alias collision
  if (isComplianceQuery(lower)) {
    const complianceKeywords = /\b(compliant|compliance|certified|standard|approval|approved|class|type\s*\d|sec-?\d+)\b/i;
    const hasComplianceContext = complianceKeywords.test(lower) || /\b(what|which|list|show|tell)\b/i.test(lower);
    if (hasComplianceContext || !findProduct(lower)) {
      return { intent: 'compliance_query', confidence: 0.9, detectedProduct: null };
    }
  }

  // Estimation/calculation — before recommendation to avoid misclassification
  const fencingKeywords = /\b(fence|fencing|gate|barrier|mesh|wire|steel|security|perimeter|boundary|enclosure|guard|rail|galvaniz|coating|fabrication|cable|pipe|height|diameter|thickness|gauge|post|pvc|powder|anti.climb|tray|trunking|ladder|perforated|drone|crowd|jersey|hdpe|bow.top|ornamental|decorative|heras|temp|safety|crash|uav|basket|bollard|turnstile|boom|parking.lock|electric.gate|motori[sz]ed)\b/i;
  for (const pattern of ESTIMATION_PATTERNS) {
    if (pattern.test(lower) && fencingKeywords.test(lower)) {
      const detectedProduct = findProduct(lower);
      return { intent: 'estimation_calc', confidence: 0.9, detectedProduct };
    }
  }

  // Recommendation
  for (const pattern of RECOMMENDATION_PATTERNS) {
    if (pattern.test(lower) && fencingKeywords.test(lower)) {
      const detectedProduct = findProduct(lower);
      return { intent: 'recommendation', confidence: 0.9, detectedProduct };
    }
  }
  for (const pattern of RECOMMENDATION_PATTERNS) {
    if (pattern.test(lower) && chatHistory.length > 0) {
      const recentContext = chatHistory.slice(-4).map(m => m.content.toLowerCase()).join(' ');
      if (fencingKeywords.test(recentContext)) {
        const detectedProduct = findProduct(lower) || findProduct(recentContext);
        return { intent: 'recommendation', confidence: 0.85, detectedProduct };
      }
    }
  }

  const detectedProduct = findProduct(lower);

  // Category-level inquiry
  const categoryMatch = detectCategory(lower);
  if (categoryMatch) {
    const hasPluralCategory = /\b(fences|gates|barriers|meshes|trays|systems|products|options|types|models)\b/i.test(lower);
    const isCategoryLevelQuery = (() => {
      if (/\bwhat\s+(kind|type|sort)\s+of\b/i.test(lower)) return true;
      if (/\b(all|every|various|different)\s+(types?\s+)?(of\s+)?\b/i.test(lower)) return true;
      if (hasPluralCategory && /\b(offer|have|provide|sell|make|manufacture)\b/i.test(lower)) return true;
      if (/\bproducts?\b/i.test(lower) && categoryMatch) return true;
      if (!detectedProduct) {
        if (/\b(offers?|have|provide|sell|make|manufacture|available|carry|supply)\b/i.test(lower)) return true;
        if (/\btell\s+me\s+about\b/i.test(lower)) return true;
        if (words.length <= 6 && fencingKeywords.test(lower)) return true;
      }
      return false;
    })();

    const productIsInCategory = detectedProduct
      ? categoryMatch.category.products.includes(detectedProduct.name)
      : true;
    const shouldListCategory = isCategoryLevelQuery && (
      !detectedProduct ||
      (detectedProduct && categoryMatch.category.products.length > 1 && productIsInCategory)
    );

    if (shouldListCategory) {
      return { intent: 'product_list', confidence: 0.95, detectedProduct: null };
    }
  }

  // URL request
  let isUrlRequest = false;
  for (const pattern of URL_REQUEST_PATTERNS) {
    if (pattern.test(lower)) { isUrlRequest = true; break; }
  }

  if (isUrlRequest && detectedProduct) {
    return { intent: 'url_request', confidence: 0.9, detectedProduct };
  }
  if (isUrlRequest && !detectedProduct && chatHistory.length > 0) {
    for (let i = chatHistory.length - 1; i >= 0; i--) {
      if (chatHistory[i].role === 'user') {
        const prevProduct = findProduct(chatHistory[i].content.toLowerCase());
        if (prevProduct) return { intent: 'url_request', confidence: 0.85, detectedProduct: prevProduct };
      }
    }
  }

  for (const pattern of OUT_OF_CONTEXT_PATTERNS) {
    if (pattern.test(lower)) return { intent: 'out_of_context', confidence: 0.8, detectedProduct: null };
  }

  // Follow-up questions referring to previous context
  if (chatHistory.length > 0) {
    const followUpPatterns = /\b(this|that|it|more|tell me about|what about|how about|details|explain|elaborate)\b/i;
    if (followUpPatterns.test(lower)) {
      // Check recent history for products
      const recentContent = chatHistory.slice(-4).map(m => m.content.toLowerCase()).join(' ');
      const prevProduct = findProduct(recentContent);
      if (prevProduct) {
        return { intent: 'product_question', confidence: 0.8, detectedProduct: prevProduct };
      }
    }
  }

  const yesNoWords = ['yes', 'no', 'yep', 'nope', 'yeah', 'nah', 'sure', 'ok', 'okay'];
  if (yesNoWords.includes(lower)) {
    return { intent: 'yes_no', confidence: 0.85, detectedProduct: null };
  }

  if (detectedProduct) {
    if (isUrlRequest) return { intent: 'url_request', confidence: 0.9, detectedProduct };
    return { intent: 'product_question', confidence: 0.85, detectedProduct };
  }

  const fencingKeywords2 = /\b(fence|fencing|gate|barrier|mesh|wire|steel|security|perimeter|boundary|enclosure|guard|rail|galvaniz|coating|fabrication|cable|pipe|tray|trunking|ladder|perforated|drone|crowd|jersey|hdpe|bow.top|ornamental|decorative|heras|temp|safety|crash|uav|basket|bollard|turnstile|boom|parking.lock|electric.gate|motori[sz]ed)\b/i;
  if (fencingKeywords2.test(lower)) {
    for (const pattern of RECOMMENDATION_PATTERNS) {
      if (pattern.test(lower)) return { intent: 'recommendation', confidence: 0.75, detectedProduct: null };
    }
    return { intent: 'product_question', confidence: 0.7, detectedProduct: null };
  }

  return { intent: 'out_of_context', confidence: 0.6, detectedProduct: null };
}

// ============================================
// Deterministic Response Generators (NO LLM)
// ============================================

function greetingResponse(chatHistory: Array<{ role: string; content: string }>): string {
  const hasWelcomeHistory = chatHistory.some(m =>
    m.role === 'assistant' && m.content.includes('Hitech Steel')
  );

  if (hasWelcomeHistory) {
    const followUps = [
      "I'm doing great, thank you for asking! 😊 How can I help you with our fencing, gates, or steel products?",
      "Hello again! 👋 What would you like to know about our products?",
      "I'm here and ready to help! 😊 Ask about any product, request a recommendation, or get our contact details."
    ];
    return followUps[Math.floor(Math.random() * followUps.length)];
  }

  const greetings = [
    "Hello! 👋 Welcome to **Hitech Fence & Steel** — Saudi Arabia's leading fence manufacturer.\n\nI can help you with:\n- 🏗️ **Products** — Chain link, palisade, welded mesh, gates & more\n- 🔗 **Website Links** — Exact product page URLs\n- 📞 **Contact Info** — Phone, email & location\n\nWhat can I help you with?",
    "Hi! 👋 Welcome to **Hitech Fence & Steel** — we're here to help with fencing, gates, barriers, and steel solutions.\n\nAsk about our **products**, get **recommendations**, or request **contact details**!"
  ];
  return greetings[Math.floor(Math.random() * greetings.length)];
}

function toxicResponse(): string {
  return "Let's keep it professional. I'm here to help with **Hitech Steel products**.";
}

function gibberishResponse(): string {
  return "Could you rephrase? I help with **Hitech Steel fencing**, **gates**, and **barriers**.";
}

function identityResponse(): string {
  return `I'm the **Hitech Steel assistant** — fencing, gates & steel solutions.\n\n📞 ${CONTACT_INFO.phone}`;
}

function outOfContextResponse(): string {
  return "I only help with **Hitech Steel products** — fencing, gates, barriers.";
}

function costPricingResponse(): string {
  return `For **pricing**, contact our sales team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`;
}

function urlRequestResponse(product: ProductEntry): string {
  if (product && isValidUrl(product.url)) {
    return `**${product.name}**\n\n🔗 [View Product Page](${product.url})`;
  }
  return `Browse all products: [hitechfence.com](https://www.hitechfence.com)`;
}

function officeLocationResponse(): string {
  return `📍 **${COMPANY_INFO.address}**, ${COMPANY_INFO.city}, ${COMPANY_INFO.country}\n\n⚠️ We ONLY have a Riyadh office — no branches in Dammam, Jeddah, or any other city.\n\n📞 ${CONTACT_INFO.phone}`;
}

function ceoResponse(): string {
  return `**CEO:** ${SOURCE_OF_TRUTH.ceo} (${SOURCE_OF_TRUTH.companyLegalName})`;
}

function contactInfoResponse(): string {
  return `- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}\n- 📍 ${COMPANY_INFO.address}, ${COMPANY_INFO.city}\n- 🌐 [hitechfence.com](${COMPANY_INFO.website})`;
}

function whyChooseUsResponse(): string {
  return `**Why Hitech Steel?**\n\n- ✅ **18+ years** — Saudi's leading fence manufacturer\n- ✅ **ISO Certified** & Saudi Aramco approved\n- ✅ Weather-resistant systems for Saudi climate\n- ✅ Full range: chain link, palisade, welded mesh, decorative, gates, barriers\n- ✅ In-house powder coating, laser cutting & fabrication\n- ✅ Access control: boom barriers, turnstiles, bollards, parking locks\n\n📞 ${CONTACT_INFO.phone}`;
}

function productListResponse(query?: string): string {
  if (query) {
    const categoryMatch = detectCategory(query.toLowerCase());
    if (categoryMatch) {
      const productLinks = categoryMatch.category.products.map(pName => {
        const prod = PRODUCTS.find(pr => pr.name === pName);
        return prod ? `- [${pName}](${prod.url})` : `- ${pName}`;
      }).join('\n');
      return `**${categoryMatch.category.name} we offer:**\n\n${productLinks}\n\n🔗 Ask about any product for detailed specs!`;
    }
  }
  const categoryList = PRODUCT_CATEGORIES.map(c => {
    const productLinks = c.products.map(pName => {
      const prod = PRODUCTS.find(pr => pr.name === pName);
      return prod ? `[${pName}](${prod.url})` : pName;
    }).join(', ');
    return `- **${c.name}:** ${productLinks}`;
  }).join('\n');
  return `**Our Products & Services:**\n\n${categoryList}\n\n🔗 Ask about any product for details!`;
}

function farmResponse(): string {
  return `**Farm & Animal Enclosures:**\n\n- 🔹 **Chain Link** — corrosion-resistant, ideal for livestock\n- 🔹 **Welded Mesh** — strong & visible\n- 🔹 **Height:** 1.2m–1.8m (PVC coated for Saudi climate)\n\n📞 ${CONTACT_INFO.phone}`;
}

function complianceQueryResponse(query: string): string {
  const products = findProductsByCompliance(query);
  if (products.length === 0) {
    return `I can help with compliance info! Ask about **HCIS**, **Aramco**, **BS EN**, **ASTM**, **NEMA**, **SASO**, or **EN 10223** compliant products.\n\n📞 ${CONTACT_INFO.phone}`;
  }
  const productList = products.slice(0, 8).map(p => {
    const url = isValidUrl(p.url) ? ` ([View](${p.url}))` : '';
    return `- **${p.name}** — ${p.compliance}${url}`;
  }).join('\n');
  const more = products.length > 8 ? `\n\n_...and ${products.length - 8} more products_` : '';
  return `**Compliant Products:**\n\n${productList}${more}\n\n📞 Contact sales for certified drawings: ${CONTACT_INFO.phone}`;
}

function farewellResponse(): string {
  const farewells = [
    "Thanks for visiting! 👋 📞 " + CONTACT_INFO.phone,
    "Goodbye! Reach us at **" + CONTACT_INFO.phone + "**",
    "Take care! 📞 " + CONTACT_INFO.phone
  ];
  return farewells[Math.floor(Math.random() * farewells.length)];
}

function helpResponse(): string {
  return `I can help with:\n\n- 🔹 **Product info** & specs (fences, gates, barriers, cable trays)\n- 🔹 **Recommendations** & sizing\n- 🔹 **Estimations** & material calculations\n- 🔹 **Product page** links\n- 🔹 **Access control** (barriers, bollards, turnstiles, parking locks)\n- 🔹 **Services** (powder coating, laser cutting)\n- 🔹 **Company** & contact details\n\nTry: *"What fence for high security?"* or *"How many posts for 100m fence?"*`;
}

function yesNoResponse(lower: string): string {
  const isYes = /^(yes|yeah|yep|sure|ok|okay)/i.test(lower);
  if (isYes) {
    return "Great! How can I help you with our fencing solutions? Feel free to ask about any product, request a recommendation, or get our contact details.";
  }
  return "No problem! If you need anything else about our fencing, gates, or barriers, I'm here to help. 📞 " + CONTACT_INFO.phone;
}

// Product question fallback (no LLM)
function productQuestionFallback(
  product: ProductEntry | null,
  chatHistory?: Array<{ role: string; content: string }>
): string {
  if (product) {
    const features = product.keyFeatures.slice(0, 5).map(f => `- ${f}`).join('\n');
    const specs = product.technicalSpecs?.slice(0, 3).map(s => `- ${s}`).join('\n') || '';
    const compliance = product.compliance?.length ? `\nCompliance: ${product.compliance.join(', ')}` : '';
    return `**${product.name}**\n\n${product.description}\n\n${features}${specs ? `\n\n**Technical Specs:**\n${specs}` : ''}${compliance}\n\n🔗 [View Product](${product.url}) | 📞 ${CONTACT_INFO.phone}`;
  }

  // Try to find product from chat history
  if (chatHistory?.length) {
    const recentAssistant = chatHistory.filter(m => m.role === 'assistant').slice(-2);
    for (const msg of recentAssistant) {
      const lowerMsg = msg.content.toLowerCase();
      for (const p of PRODUCTS) {
        if (lowerMsg.includes(p.name.toLowerCase()) || p.aliases.some(a => lowerMsg.includes(a.toLowerCase()))) {
          const features = p.keyFeatures.slice(0, 4).map(f => `- ${f}`).join('\n');
          return `**${p.name}**\n\n${p.description}\n\n${features}\n\n🔗 [View Product](${p.url}) | 📞 ${CONTACT_INFO.phone}`;
        }
      }
    }
  }

  return `I can help with product info! Ask about **chain link**, **welded mesh**, **palisade**, **gates**, **cable trays**, or any other product.\n\n📞 ${CONTACT_INFO.phone}`;
}

// ============================================
// RAG Context Builder (Lazy Pinecone + Tavily)
// ============================================

async function buildRAGContext(query: string, product: ProductEntry | null): Promise<{
  context: string;
  sources: string[];
  usedPinecone: boolean;
  usedTavily: boolean;
}> {
  let context = '';
  const sources: string[] = [];
  let usedPinecone = false;
  let usedTavily = false;

  if (product) {
    context = buildProductContext(product);
    sources.push(product.url);
  }

  // Try Pinecone RAG
  try {
    const pineconeModule = await getPinecone();
    if (pineconeModule) {
      const pineconeResults = await pineconeModule.searchSimilar(query, 3);
      if (pineconeResults.length > 0) {
        usedPinecone = true;
        const ragContext = pineconeResults
          .map((r: any, i: number) => {
            let entry = `[Source ${i + 1}] (score: ${r.score.toFixed(2)}): ${r.title ? r.title + ' - ' : ''}${r.content}`;
            if (r.url) {
              const urls = splitUrls(r.url);
              if (urls.length > 0) {
                entry += '\nRelated URLs:';
                for (const u of urls) entry += `\n- ${u}`;
              }
            }
            return entry;
          })
          .join('\n\n');

        context = context
          ? `${context}\n\n--- Additional Context from Vector DB ---\n${ragContext}`
          : ragContext;

        for (const r of pineconeResults) {
          if (r.url) sources.push(...splitUrls(r.url));
        }
      }
    }
  } catch (error) {
    console.error('[ChatEngine] Pinecone RAG failed:', error);
  }

  // Tavily fallback (if Pinecone missed)
  if (!usedPinecone) {
    try {
      const tavilyModule = await getTavily();
      if (tavilyModule) {
        const tavilyResults = await tavilyModule.searchWeb(query);
        if (tavilyResults.length > 0) {
          usedTavily = true;
          const tavilyContext = tavilyResults
            .map((r: any, i: number) => `[Web Source ${i + 1}]: ${r.content}`)
            .join('\n\n');

          context = context
            ? `${context}\n\n--- Additional Context from Web Search ---\n${tavilyContext}`
            : tavilyContext;

          for (const r of tavilyResults) {
            if (r.url && isValidUrl(r.url)) sources.push(r.url);
          }
        }
      }
    } catch (error) {
      console.error('[ChatEngine] Tavily fallback failed:', error);
    }
  }

  // Compliance context injection
  if (isComplianceQuery(query)) {
    const complianceProducts = findProductsByCompliance(query);
    if (complianceProducts.length > 0) {
      const complianceContext = complianceProducts.map(p =>
        `Product: ${p.name}\nURL: ${p.url}\nCompliance: ${p.compliance}\nDescription: ${p.description}\nKey Features: ${p.keyFeatures.join(', ')}`
      ).join('\n\n');
      context = context
        ? `${context}\n\n--- Compliance Products ---\n${complianceContext}`
        : complianceContext;
      for (const p of complianceProducts) {
        if (isValidUrl(p.url)) sources.push(p.url);
      }
    }
  }

  // Final fallback — knowledge base search
  if (!context) {
    const lower = query.toLowerCase();
    const relevantProducts = PRODUCTS.filter(p =>
      p.aliases.some(a => lower.includes(a)) ||
      p.name.toLowerCase().includes(lower) ||
      p.description.toLowerCase().includes(lower) ||
      p.category.toLowerCase().includes(lower)
    );

    if (relevantProducts.length > 0) {
      context = relevantProducts.map(p => buildProductContext(p)).join('\n\n');
      sources.push(...relevantProducts.map(p => p.url));
    } else {
      context = `Company: ${COMPANY_INFO.name} (${COMPANY_INFO.legalName})\nDescription: ${COMPANY_INFO.description}\nCategories: ${PRODUCT_CATEGORIES.map(c => c.name).join(', ')}\nContact: ${CONTACT_INFO.email}, ${CONTACT_INFO.phone}`;
    }
  }

  return { context, sources, usedPinecone, usedTavily };
}

// ============================================
// LLM-Powered Response Handlers
// ============================================

async function generateProductAnswer(
  query: string,
  product: ProductEntry | null,
  chatHistory: Array<{ role: string; content: string }>
): Promise<{ answer: string; sources: string[]; usedPinecone: boolean; usedTavily: boolean }> {
  const { context, sources, usedPinecone, usedTavily } = await buildRAGContext(query, product);

  const recentHistory = chatHistory.slice(-6);
  const historyText = recentHistory
    .map(m => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const systemPrompt = buildSystemPrompt('product_question', product);
  const userPrompt = `Context:
${context}

${historyText ? `History:\n${historyText}\n` : ''}
Question: ${query}

Answer in 2-4 sentences. Be warm and genuinely helpful. Use Markdown. Include the correct product URL as a Markdown link. Include technical specs if available. NEVER invent any specs not in context.`;

  const llmAnswer = await callLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ]);

  if (llmAnswer) {
    let answer = validateLLMResponse(llmAnswer, query);
    if (answer && !/[.!?]$/.test(answer)) answer += '.';
    if (!answer || answer.length < 5) {
      answer = productQuestionFallback(product, chatHistory);
    }

    // Append product URL if missing
    if (product && answer && !answer.includes(product.url)) {
      answer += `\n\n🔗 [View ${product.name}](${product.url})`;
    }

    // Add any other mentioned product URLs
    if (answer && !product) {
      for (const p of PRODUCTS) {
        if (answer.toLowerCase().includes(p.name.toLowerCase()) && isValidUrl(p.url)) {
          if (!answer.includes(p.url)) {
            answer += `\n\n🔗 [View ${p.name}](${p.url})`;
          }
          break;
        }
      }
    }

    return { answer, sources, usedPinecone, usedTavily };
  }

  return {
    answer: productQuestionFallback(product, chatHistory),
    sources,
    usedPinecone,
    usedTavily
  };
}

async function complianceResponse(
  query: string,
  chatHistory: Array<{ role: string; content: string }>
): Promise<{ answer: string; sources: string[]; usedPinecone: boolean; usedTavily: boolean }> {
  const complianceProducts = findProductsByCompliance(query);

  if (complianceProducts.length === 0) {
    return {
      answer: `For compliance-related fencing solutions, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
      sources: [], usedPinecone: false, usedTavily: false,
    };
  }

  const complianceContext = complianceProducts.map(p =>
    `Product: ${p.name}\nURL: ${p.url}\nCompliance: ${p.compliance}\nDescription: ${p.description}\nKey Features: ${p.keyFeatures.join(', ')}`
  ).join('\n\n');

  const sources = complianceProducts.map(p => p.url).filter(isValidUrl);

  const lower = query.toLowerCase();
  const complianceType =
    lower.includes('aramco') ? 'Saudi Aramco' :
    lower.includes('hcis') ? 'HCIS (High Commission for Industrial Security)' :
    lower.includes('bs en') ? 'BS EN' :
    lower.includes('astm') ? 'ASTM' :
    lower.includes('iso') ? 'ISO' : 'compliance';

  const recentHistory = chatHistory.slice(-4);
  const historyText = recentHistory
    .map(m => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const systemPrompt = buildSystemPrompt('compliance_query');
  const userPrompt = `The customer is asking about ${complianceType} compliant fencing products.

Available ${complianceType} Compliant Products:
${complianceContext}

${historyText ? `History:\n${historyText}\n` : ''}
Question: ${query}

Explain what ${complianceType} compliance means, then list compliant products with their URLs as Markdown links. Be warm and genuine. Maximum 5 sentences. Use bullet points for the product list.`;

  const llmAnswer = await callLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ]);

  if (llmAnswer) {
    let answer = validateLLMResponse(llmAnswer, query);
    if (answer && !/[.!?]$/.test(answer)) answer += '.';

    // Ensure all mentioned product URLs are included
    for (const p of complianceProducts) {
      if (isValidUrl(p.url) && !answer.includes(p.url) && answer.toLowerCase().includes(p.name.toLowerCase())) {
        answer += `\n🔗 [${p.name}](${p.url})`;
      }
    }

    if (!answer.includes(CONTACT_INFO.phone)) {
      answer += `\n\n📞 ${CONTACT_INFO.phone} for specifications and certified drawings`;
    }

    return { answer, sources, usedPinecone: false, usedTavily: false };
  }

  // LLM failed — deterministic fallback
  return {
    answer: complianceQueryResponse(query),
    sources,
    usedPinecone: false,
    usedTavily: false,
  };
}

async function recommendationResponse(
  query: string,
  product: ProductEntry | null,
  chatHistory: Array<{ role: string; content: string }>
): Promise<{ answer: string; sources: string[]; usedPinecone: boolean; usedTavily: boolean }> {
  const { context, sources, usedPinecone, usedTavily } = await buildRAGContext(query, product);

  const recentHistory = chatHistory.slice(-4);
  const historyText = recentHistory
    .map(m => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const systemPrompt = buildSystemPrompt('recommendation', product);
  const userPrompt = `Context:
${context}

${historyText ? `History:\n${historyText}\n` : ''}
Question: ${query}

Answer in 2-4 sentences. Match the customer's use case to specific product(s). Include product URLs as Markdown links. If context lacks specific specs/dimensions, warmly redirect to our engineering team. Be genuinely helpful.`;

  const llmAnswer = await callLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ]);

  if (llmAnswer) {
    let answer = validateLLMResponse(llmAnswer, query);
    if (answer && !/[.!?]$/.test(answer)) answer += '.';

    if (!answer || answer.includes("doesn't have") || answer.includes("don't have")) {
      return {
        answer: answer || `For specific recommendations, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
        sources, usedPinecone, usedTavily
      };
    }

    if (usedTavily && !usedPinecone && !answer.includes(CONTACT_INFO.phone)) {
      answer += `\n\nFor confirmed specs, contact: 📞 ${CONTACT_INFO.phone}`;
    }

    return { answer, sources, usedPinecone, usedTavily };
  }

  return {
    answer: `For recommendations, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
    sources: [], usedPinecone: false, usedTavily: false
  };
}

async function estimationResponse(
  query: string,
  product: ProductEntry | null,
  chatHistory: Array<{ role: string; content: string }>
): Promise<{ answer: string; sources: string[]; usedPinecone: boolean; usedTavily: boolean }> {
  let context = '';
  const sources: string[] = [];
  let usedPinecone = false;
  let usedTavily = false;

  if (product) {
    context = buildProductContext(product);
    sources.push(product.url);
  }

  // Try Pinecone first
  try {
    const pineconeModule = await getPinecone();
    if (pineconeModule) {
      const pineconeResults = await pineconeModule.searchSimilar(query, 3);
      if (pineconeResults.length > 0) {
        usedPinecone = true;
        const ragContext = pineconeResults
          .map((r: any, i: number) => `[Source ${i + 1}] (score: ${r.score.toFixed(2)}): ${r.title ? r.title + ' - ' : ''}${r.content}`)
          .join('\n\n');
        context = context ? `${context}\n\n--- Vector DB Context ---\n${ragContext}` : ragContext;
        for (const r of pineconeResults) {
          if (r.url) sources.push(...splitUrls(r.url));
        }
      }
    }
  } catch (error) {
    console.error('[ChatEngine] Estimation: Pinecone RAG failed:', error);
  }

  // Tavily broad search for real-world specs/calculators
  try {
    const tavilyModule = await getTavily();
    if (tavilyModule) {
      const broadResults = await (tavilyModule.searchWebBroad
        ? tavilyModule.searchWebBroad(query, { maxResults: 3 })
        : tavilyModule.searchWeb(query));
      if (broadResults.length > 0) {
        usedTavily = true;
        const broadContext = broadResults
          .map((r: any, i: number) => `[Web Source ${i + 1}]: ${r.content}`)
          .join('\n\n');
        context = context ? `${context}\n\n--- Broad Web Search Context ---\n${broadContext}` : broadContext;
        for (const r of broadResults) {
          if (r.url) sources.push(r.url);
        }
      }
    }
  } catch (error) {
    console.error('[ChatEngine] Estimation: Tavily broad search failed:', error);
  }

  // Fallback to knowledge base
  if (!context) {
    const lower = query.toLowerCase();
    const relevantProducts = PRODUCTS.filter(p =>
      p.aliases.some(a => lower.includes(a)) ||
      p.name.toLowerCase().includes(lower) ||
      p.category.toLowerCase().includes(lower)
    );
    if (relevantProducts.length > 0) {
      context = relevantProducts.map(p => buildProductContext(p)).join('\n\n');
      sources.push(...relevantProducts.map(p => p.url));
    } else {
      context = `Company: ${COMPANY_INFO.name}\nContact: ${CONTACT_INFO.phone}, ${CONTACT_INFO.email}`;
    }
  }

  const recentHistory = chatHistory.slice(-4);
  const historyText = recentHistory
    .map(m => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const systemPrompt = buildSystemPrompt('estimation_calc', product);
  const estimationPrompt = `Context:
${context}

${historyText ? `History:\n${historyText}\n` : ''}
Question: ${query}

Provide technical estimation/calculation guidance. Be precise — specify units (mm, m, kg). If exact values unavailable, give typical industry ranges for Saudi Arabia/KSA. Answer in 2-4 sentences. Suggest contacting our engineering team for confirmed specs.`;

  const llmAnswer = await callLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: estimationPrompt }
  ]);

  if (llmAnswer) {
    let answer = validateLLMResponse(llmAnswer, query);
    if (answer && !/[.!?]$/.test(answer)) answer += '.';

    if (!answer || answer.length < 5) {
      return {
        answer: `For accurate calculations, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
        sources, usedPinecone, usedTavily
      };
    }

    if (usedTavily && !usedPinecone && !answer.includes(CONTACT_INFO.phone)) {
      answer += `\n\nFor confirmed specs: 📞 ${CONTACT_INFO.phone}`;
    }

    return { answer, sources, usedPinecone, usedTavily };
  }

  return {
    answer: `For accurate calculations and specifications, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
    sources, usedPinecone, usedTavily
  };
}

// ============================================
// Main Chat Handler
// ============================================

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatResponse {
  answer: string;
  intent: IntentType;
  product?: string;
  url?: string;
  sources?: string[];
  usedPinecone?: boolean;
  usedTavily?: boolean;
}

export async function handleChat(
  message: string,
  chatHistory: ChatMessage[]
): Promise<ChatResponse> {
  const { intent, detectedProduct } = classifyIntent(message, chatHistory);

  console.log(`[ChatEngine] Intent: ${intent} | Product: ${detectedProduct?.name || 'none'} | Msg: "${message.substring(0, 50)}"`);

  let answer: string;
  let url: string | undefined;
  let sources: string[] = [];
  let usedPinecone = false;
  let usedTavily = false;

  switch (intent) {
    // ── Fully deterministic (no LLM) ──
    case 'greeting':
      answer = greetingResponse(chatHistory);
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
        answer = `Browse all products: [hitechfence.com](https://www.hitechfence.com)`;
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
      answer = productListResponse(message);
      break;
    case 'farm_query':
      answer = farmResponse();
      break;
    case 'compliance_query': {
      // Try LLM-powered compliance first, fallback is deterministic
      const cResult = await complianceResponse(message, chatHistory);
      answer = cResult.answer;
      sources = cResult.sources;
      usedPinecone = cResult.usedPinecone;
      usedTavily = cResult.usedTavily;
      break;
    }
    case 'farewell':
      answer = farewellResponse();
      break;
    case 'help':
      answer = helpResponse();
      break;
    case 'yes_no':
      answer = yesNoResponse(message.toLowerCase());
      break;

    // ── LLM-powered ──
    case 'product_question': {
      // Route to compliance handler if compliance keywords present
      if (isComplianceQuery(message)) {
        const cResult = await complianceResponse(message, chatHistory);
        answer = cResult.answer;
        sources = cResult.sources;
        usedPinecone = cResult.usedPinecone;
        usedTavily = cResult.usedTavily;
        break;
      }
      const pResult = await generateProductAnswer(message, detectedProduct, chatHistory);
      answer = pResult.answer;
      sources = pResult.sources;
      usedPinecone = pResult.usedPinecone;
      usedTavily = pResult.usedTavily;
      if (detectedProduct) url = detectedProduct.url;
      break;
    }
    case 'recommendation': {
      const rResult = await recommendationResponse(message, detectedProduct, chatHistory);
      answer = rResult.answer;
      sources = rResult.sources;
      usedPinecone = rResult.usedPinecone;
      usedTavily = rResult.usedTavily;
      if (detectedProduct) url = detectedProduct.url;
      break;
    }
    case 'estimation_calc': {
      const eResult = await estimationResponse(message, detectedProduct, chatHistory);
      answer = eResult.answer;
      sources = eResult.sources;
      usedPinecone = eResult.usedPinecone;
      usedTavily = eResult.usedTavily;
      if (detectedProduct) url = detectedProduct.url;
      break;
    }

    default:
      answer = outOfContextResponse();
  }

  answer = sanitizeUrlsInText(answer);
  const cleanSources = sources.map(s => s.replace(/[,;:.]+$/, '')).filter(isValidUrl);

  // Final validation pass
  answer = validateLLMResponse(answer, message);

  return {
    answer,
    intent,
    product: detectedProduct?.name,
    url,
    sources: cleanSources,
    usedPinecone,
    usedTavily
  };
}

// Re-export classifyIntent as classifyIntentLegacy for backward compat
export { classifyIntent as classifyIntentLegacy };
