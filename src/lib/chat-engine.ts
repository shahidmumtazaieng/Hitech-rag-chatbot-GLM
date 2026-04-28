/**
 * Hitech Fence - Zero-Hallucination Chat Engine
 * V9: Fixed compliance/HCIS/Aramco responses, improved RAG context with specs
 *
 * KEY PRINCIPLES:
 * 1. NEVER use LLM for greetings, toxic input, or out-of-context questions
 * 2. NEVER let LLM generate URLs - only use verified URLs from knowledge base
 * 3. NEVER let LLM provide prices or costs - always redirect to sales
 * 4. Classify intent BEFORE deciding whether to use LLM (via guardrails)
 * 5. Validate every LLM response before sending (via guardrails)
 * 6. Keep ALL responses CONCISE — answer the intent directly, no filler
 * 7. Use Groq SDK (llama-3.3-70b-versatile) for LLM calls
 * 8. Use Tavily for estimation/recommendation queries as fallback
 * 9. Use Pinecone RAG as additional context source
 */

// Import the guardrails module for classification & validation
import {
  classifyInput,
  classifyWithContext,
  validateResponse,
  buildSystemPrompt,
  type InputType,
  type ClassificationResult,
} from './guardrails';

// Import knowledge-base for RAG context building
import {
  findProduct,
  findProductsByCompliance,
  isComplianceQuery,
  getProductUrl,
  PRODUCTS,
  PRODUCT_CATEGORIES,
  COMPANY_INFO,
  CONTACT_INFO,
  isValidUrl,
  extractValidUrls,
  type ProductEntry
} from './knowledge-base';

// Re-export types for backward compatibility
export type { InputType as IntentType };
export type { ClassificationResult };

// ============================================
// Lazy-loaded modules (loaded on first use)
// These modules use pinecone, tavily, etc.
// which may crash Next.js if loaded at startup.
// ============================================

let _groqInstance: any | null = null;
let _zaiInstance: any | null = null;
let _pineconeModule: typeof import('./pinecone-rag') | null = null;
let _pineconeLoadFailed = false;
let _tavilyModule: typeof import('./tavily-search') | null = null;

// ============================================
// LLM Client — Groq SDK (primary) + z-ai-web-dev-sdk (fallback)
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
      console.error('[ChatEngine] Groq LLM error, falling back:', error);
      _groqInstance = null;
    }
  }

  // 2. Fallback to z-ai-web-dev-sdk (longer timeout for first init)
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
    }
  }

  return null;
}

// ============================================
// Pinecone / Tavily lazy loaders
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
// Context-Aware Classification Wrapper
// ============================================

function classifyWithHistory(
  message: string,
  chatHistory: Array<{ role: string; content: string }>
): ClassificationResult {
  return classifyWithContext(message, chatHistory);
}

// ============================================
// URL Formatting Utilities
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

// ============================================
// Build Product Context with Technical Specs
// ============================================

function buildProductContext(product: ProductEntry): string {
  let context = `Product: ${product.name}\nURL: ${product.url}\nCategory: ${product.category}\nDescription: ${product.description}\nKey Features: ${product.keyFeatures.join(', ')}`;
  
  if (product.technicalSpecs && product.technicalSpecs.length > 0) {
    context += `\nTechnical Specs: ${product.technicalSpecs.join('; ')}`;
  }
  
  if (product.compliance && product.compliance.length > 0) {
    context += `\nCompliance: ${product.compliance.join(', ')}`;
  }
  
  if (product.applications && product.applications.length > 0) {
    context += `\nApplications: ${product.applications.join(', ')}`;
  }
  
  return context;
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
        
        if (context) context += `\n\n--- Additional Context from Vector DB ---\n${ragContext}`;
        else context = ragContext;

        for (const r of pineconeResults) {
          if (r.url) sources.push(...splitUrls(r.url));
        }
      }
    }
  } catch (error) {
    console.error('[ChatEngine] Pinecone RAG failed:', error);
  }

  // Try Tavily fallback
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
          
          if (context) context += `\n\n--- Additional Context from Web Search ---\n${tavilyContext}`;
          else context = tavilyContext;

          for (const r of tavilyResults) {
            if (r.url && isValidUrl(r.url)) sources.push(r.url);
          }
        }
      }
    } catch (error) {
      console.error('[ChatEngine] Tavily fallback failed:', error);
    }
  }

  // Fallback to knowledge base
  if (!context) {
    const lower = query.toLowerCase();
    let relevantProducts = PRODUCTS.filter(p => {
      return p.aliases.some(a => lower.includes(a)) || 
             p.name.toLowerCase().includes(lower) ||
             p.description.toLowerCase().includes(lower) ||
             p.category.toLowerCase().includes(lower);
    });
    
    if (relevantProducts.length === 0 && product) {
      relevantProducts = [product];
    }
    
    if (relevantProducts.length > 0) {
      context = relevantProducts.map(p => buildProductContext(p)).join('\n\n');
      sources.push(...relevantProducts.map(p => p.url));
    } else {
      context = `Company: ${COMPANY_INFO.name} (${COMPANY_INFO.legalName})\nDescription: ${COMPANY_INFO.description}\nCategories: ${PRODUCT_CATEGORIES.map(c => c.name).join(', ')}\nContact: ${CONTACT_INFO.email}, ${CONTACT_INFO.phone}`;
    }
  }

  // Add compliance context if the query mentions compliance terms
  if (isComplianceQuery(query)) {
    const complianceProducts = findProductsByCompliance(query);
    if (complianceProducts.length > 0) {
      const complianceContext = complianceProducts.map(p => 
        `Product: ${p.name}\nURL: ${p.url}\nCompliance: ${p.compliance}\nDescription: ${p.description}\nKey Features: ${p.keyFeatures.join(', ')}`
      ).join('\n\n');
      if (context) context += `\n\n--- Compliance Products ---\n${complianceContext}`;
      else context = complianceContext;
      for (const p of complianceProducts) {
        if (isValidUrl(p.url)) sources.push(p.url);
      }
    }
  }

  return { context, sources, usedPinecone, usedTavily };
}

// ============================================
// LLM-Powered Response (with guardrails validation)
// ============================================

async function generateProductAnswer(
  query: string,
  product: ProductEntry | null,
  chatHistory: Array<{role: string; content: string}>
): Promise<{ answer: string; sources: string[]; usedPinecone: boolean; usedTavily: boolean }> {
  const { context, sources, usedPinecone, usedTavily } = await buildRAGContext(query, product);
  
  const recentHistory = chatHistory.slice(-6);
  const historyText = recentHistory
    .map(m => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const classification: ClassificationResult = {
    type: 'product_inquiry',
    confidence: 0.85,
    handled: false,
    detectedProduct: product,
  };
  const systemPrompt = buildSystemPrompt(classification);

  const userPrompt = `Context:
${context}

${historyText ? `History:\n${historyText}\n` : ''}
Question: ${query}

Answer in 2-4 sentences. Be warm, humble, and genuinely helpful. Use a professional yet caring tone. No robotic filler. Use Markdown formatting. ALWAYS include the correct product URL as a Markdown link when mentioning a specific product. No URLs unless from the approved list. Include technical specs if available in context.`;

  const llmAnswer = await callLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ]);

  if (llmAnswer) {
    const validation = validateResponse(llmAnswer, query);
    let answer = validation.cleanedResponse;

    if (answer && !/[.!?]$/.test(answer)) answer += '.';
    
    if (!answer || answer.length < 5) {
      answer = productQuestionFallback(product, chatHistory);
    }

    // Ensure product URL is included in the answer
    if (product && answer && !answer.includes(product.url)) {
      answer += `\n\n🔗 [View ${product.name}](${product.url})`;
    }

    // If no specific product detected but LLM mentioned product names, add URLs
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

    return {
      answer: answer || productQuestionFallback(product, chatHistory),
      sources,
      usedPinecone,
      usedTavily
    };
  }

  return {
    answer: productQuestionFallback(product, chatHistory),
    sources,
    usedPinecone,
    usedTavily
  };
}

// ============================================
// Compliance Response — uses LLM with compliance product context
// Instead of static lists, generates informative responses
// ============================================

async function complianceResponse(
  query: string,
  chatHistory: Array<{role: string; content: string}>
): Promise<{ answer: string; sources: string[]; usedPinecone: boolean; usedTavily: boolean }> {
  // Get all compliance products with full details
  const complianceProducts = findProductsByCompliance(query);
  
  if (complianceProducts.length === 0) {
    return {
      answer: `For compliance-related fencing solutions, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
      sources: [],
      usedPinecone: false,
      usedTavily: false,
    };
  }

  // Build rich compliance context for the LLM
  const complianceContext = complianceProducts.map(p => 
    `Product: ${p.name}\nURL: ${p.url}\nCompliance: ${p.compliance}\nDescription: ${p.description}\nKey Features: ${p.keyFeatures.join(', ')}`
  ).join('\n\n');

  const sources = complianceProducts.map(p => p.url).filter(isValidUrl);

  // Determine what type of compliance this is
  const lower = query.toLowerCase();
  const complianceType = lower.includes('aramco') ? 'Saudi Aramco' : 
                         lower.includes('hcis') ? 'HCIS (High Commission for Industrial Security)' :
                         lower.includes('bs en') ? 'BS EN' : 'compliance';

  const recentHistory = chatHistory.slice(-4);
  const historyText = recentHistory
    .map(m => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const classification: ClassificationResult = {
    type: 'compliance_inquiry',
    confidence: 0.9,
    handled: false,
    detectedProduct: null,
  };
  const systemPrompt = buildSystemPrompt(classification);

  const userPrompt = `The customer is asking about ${complianceType} compliant fencing products.

Available ${complianceType} Compliant Products:
${complianceContext}

${historyText ? `History:\n${historyText}\n` : ''}
Question: ${query}

Answer the customer's question about ${complianceType} compliant fencing. Explain what ${complianceType} compliance means and which products meet the standard. Include product URLs as Markdown links. Be warm, humble, and genuinely helpful — show you care about their compliance needs. Maximum 4-5 sentences. Format product list with bullet points.`;

  const llmAnswer = await callLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ]);

  if (llmAnswer) {
    const validation = validateResponse(llmAnswer, query);
    let answer = validation.cleanedResponse;
    if (answer && !/[.!?]$/.test(answer)) answer += '.';

    // Verify all compliance product URLs are included
    for (const p of complianceProducts) {
      if (isValidUrl(p.url) && !answer.includes(p.url)) {
        // Only add URL if the product name is mentioned in the answer
        if (answer.toLowerCase().includes(p.name.toLowerCase())) {
          answer += `\n🔗 [${p.name}](${p.url})`;
        }
      }
    }

    // Add contact info
    if (!answer.includes(CONTACT_INFO.phone)) {
      answer += `\n\n📞 ${CONTACT_INFO.phone} for specifications`;
    }

    return { answer, sources, usedPinecone: false, usedTavily: false };
  }

  // LLM fallback — use rich deterministic response
  const productList = complianceProducts.map(p =>
    `- [${p.name}](${p.url}) — ${p.compliance}: ${p.description.split('.')[0]}`
  ).join('\n');

  return {
    answer: `**${complianceType} Compliant Products:**\n\n${productList}\n\n📞 ${CONTACT_INFO.phone} for specifications`,
    sources,
    usedPinecone: false,
    usedTavily: false,
  };
}

// Recommendation — uses guardrails system prompt + Tavily for web search
async function recommendationResponse(
  query: string,
  product: ProductEntry | null,
  chatHistory: Array<{role: string; content: string}>
): Promise<{ answer: string; sources: string[]; usedPinecone: boolean; usedTavily: boolean }> {
  const { context, sources, usedPinecone, usedTavily } = await buildRAGContext(query, product);

  const recentHistory = chatHistory.slice(-4);
  const historyText = recentHistory
    .map(m => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const classification: ClassificationResult = {
    type: 'recommendation',
    confidence: 0.9,
    handled: false,
    detectedProduct: product,
  };
  const systemPrompt = buildSystemPrompt(classification);

  const userPrompt = `Context:
${context}

${historyText ? `History:\n${historyText}\n` : ''}
Question: ${query}

Answer in 2-4 sentences. Be warm, humble, and genuinely helpful. Use a professional yet caring tone. No robotic filler. If context lacks specific specs/dimensions, warmly redirect to our engineering team. Include product URLs as Markdown links when recommending specific products.`;

  const llmAnswer = await callLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ]);

  if (llmAnswer) {
    const validation = validateResponse(llmAnswer, query);
    let answer = validation.cleanedResponse;
    if (answer && !/[.!?]$/.test(answer)) answer += '.';

    if (!answer || answer.includes("doesn't have") || answer.includes("don't have") || answer.includes("contact our")) {
      return {
        answer: answer || `For specific recommendations, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
        sources, usedPinecone, usedTavily
      };
    }

    if (usedTavily && !usedPinecone) {
      answer += `\n\nFor confirmed specs, contact: 📞 ${CONTACT_INFO.phone}`;
    }

    return { answer, sources, usedPinecone, usedTavily };
  }

  return {
    answer: `For recommendations, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
    sources: [],
    usedPinecone: false,
    usedTavily: false
  };
}

// ============================================
// Estimation / Calculation Response
// Uses Tavily broad search for real-world specs
// ============================================

async function estimationResponse(
  query: string,
  product: ProductEntry | null,
  chatHistory: Array<{role: string; content: string}>
): Promise<{ answer: string; sources: string[]; usedPinecone: boolean; usedTavily: boolean }> {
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
          .map((r: any, i: number) => `[Source ${i + 1}] (score: ${r.score.toFixed(2)}): ${r.title ? r.title + ' - ' : ''}${r.content}`)
          .join('\n\n');
        
        if (context) context += `\n\n--- Vector DB Context ---\n${ragContext}`;
        else context = ragContext;

        for (const r of pineconeResults) {
          if (r.url) sources.push(...splitUrls(r.url));
        }
      }
    }
  } catch (error) {
    console.error('[ChatEngine] Estimation: Pinecone RAG failed:', error);
  }

  // Try Tavily broad search for real-world specs/calculators
  try {
    const tavilyModule = await getTavily();
    if (tavilyModule) {
      const broadResults = await tavilyModule.searchWebBroad(query, { maxResults: 3 });
      if (broadResults.length > 0) {
        usedTavily = true;
        const broadContext = broadResults
          .map((r: any, i: number) => `[Web Source ${i + 1}]: ${r.content}`)
          .join('\n\n');
        
        if (context) context += `\n\n--- Broad Web Search Context ---\n${broadContext}`;
        else context = broadContext;

        for (const r of broadResults) {
          if (r.url) sources.push(r.url);
        }
      }
    }
  } catch (error) {
    console.error('[ChatEngine] Estimation: Tavily broad search failed:', error);
  }

  // Fallback to knowledge base product search
  if (!context) {
    const lower = query.toLowerCase();
    const relevantProducts = PRODUCTS.filter(p => {
      return p.aliases.some(a => lower.includes(a)) || 
             p.name.toLowerCase().includes(lower) ||
             p.category.toLowerCase().includes(lower);
    });
    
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

  const classification: ClassificationResult = {
    type: 'estimation_calc',
    confidence: 0.85,
    handled: false,
    detectedProduct: product,
  };
  const systemPrompt = buildSystemPrompt(classification);

  const estimationPrompt = `You are providing technical estimation/calculation guidance for fencing projects. Be precise and technical. If you provide measurements, specify units. If you're unsure about exact values, provide typical ranges used in the fencing industry in Saudi Arabia/KSA.

Context:
${context}

${historyText ? `History:\n${historyText}\n` : ''}
Question: ${query}

Answer in 2-4 sentences. Be warm, humble, and genuinely helpful with technical guidance. Use a professional yet caring tone. No robotic filler. Use bullet points only for lists. If exact specs are unavailable, provide typical ranges and warmly suggest contacting our engineering team.`;

  const llmAnswer = await callLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: estimationPrompt }
  ]);

  if (llmAnswer) {
    const validation = validateResponse(llmAnswer, query);
    let answer = validation.cleanedResponse;

    if (answer && !/[.!?]$/.test(answer)) answer += '.';

    if (!answer || answer.length < 5) {
      return {
        answer: `For accurate calculations and specifications, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
        sources,
        usedPinecone,
        usedTavily
      };
    }

    if (usedTavily && !usedPinecone && !answer.includes(CONTACT_INFO.phone)) {
      answer += `\n\nFor confirmed specs: 📞 ${CONTACT_INFO.phone}`;
    }

    return { answer, sources, usedPinecone, usedTavily };
  }

  return {
    answer: `For accurate calculations and specifications, contact our engineering team:\n\n- 📞 ${CONTACT_INFO.phone}\n- 📧 ${CONTACT_INFO.email}`,
    sources,
    usedPinecone,
    usedTavily
  };
}

// Product question without LLM — uses knowledge base only
function productQuestionFallback(
  product: ProductEntry | null,
  chatHistory?: Array<{ role: string; content: string }>
): string {
  if (product) {
    const features = product.keyFeatures.slice(0, 4).map(f => `- ${f}`).join('\n');
    const specs = product.technicalSpecs?.slice(0, 3).map(s => `- ${s}`).join('\n') || '';
    const compliance = product.compliance?.length ? `\nCompliance: ${product.compliance.join(', ')}` : '';
    return `**${product.name}**\n\n${product.description}\n\n${features}${specs ? `\n\n**Technical Specs:**\n${specs}` : ''}${compliance}\n\n🔗 [View Product](${product.url}) | 📞 ${CONTACT_INFO.phone}`;
  }

  // Try to find product context from chat history
  if (chatHistory && chatHistory.length > 0) {
    const recentAssistant = chatHistory
      .filter(m => m.role === 'assistant')
      .slice(-2);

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

  return `We'd be honored to help you with product info! Feel free to ask about **chain link**, **welded mesh**, **palisade**, **gates**, or any other product.\n\n📞 ${CONTACT_INFO.phone}`;
}

// ============================================
// Main Chat Handler — uses guardrails for classification
// ============================================

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatResponse {
  answer: string;
  intent: InputType;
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
  const classification = classifyWithHistory(message, chatHistory);
  const { type: intent, detectedProduct } = classification;
  
  console.log(`[ChatEngine] Intent: ${intent} | Product: ${detectedProduct?.name || 'none'} | Msg: "${message.substring(0, 50)}"`);
  
  // If handled deterministically, return the pre-built response
  if (classification.handled && classification.response) {
    return {
      answer: classification.response,
      intent,
      product: detectedProduct?.name,
      url: detectedProduct?.url,
      sources: [],
      usedPinecone: false,
      usedTavily: false,
    };
  }

  let answer: string;
  let url: string | undefined;
  let sources: string[] = [];
  let usedPinecone = false;
  let usedTavily = false;
  
  switch (intent) {
    case 'compliance_inquiry': {
      // HCIS/Aramco/BS EN queries — use LLM with compliance product context
      const cResult = await complianceResponse(message, chatHistory);
      answer = cResult.answer;
      sources = cResult.sources;
      usedPinecone = cResult.usedPinecone;
      usedTavily = cResult.usedTavily;
      break;
    }
    case 'product_inquiry': {
      // Check if this is a compliance query even though it was classified as product_inquiry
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
    case 'general_inquiry': {
      const gResult = await generateProductAnswer(message, detectedProduct, chatHistory);
      answer = gResult.answer;
      sources = gResult.sources;
      usedPinecone = gResult.usedPinecone;
      usedTavily = gResult.usedTavily;
      break;
    }
    default: {
      answer = "I help with **Hitech Steel products** — fencing, gates, barriers. How can I assist you?";
    }
  }
  
  answer = sanitizeUrlsInText(answer);
  const cleanSources = sources.map(s => s.replace(/[,;:.]+$/, '')).filter(isValidUrl);
  
  // Final validation pass
  const finalValidation = validateResponse(answer, message);
  answer = finalValidation.cleanedResponse;
  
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

// Re-export classifyInput for backward compat
export { classifyInput as classifyIntent };
