# Task 3-6: Fix Frontend-Backend Connectivity & Integrate Groq LLM with RAG Pipeline

## Agent: Code Agent
## Task ID: 3-6

---

## Work Log

### Task 1: Rewrite `/src/app/api/chat/route.ts`
- **Problem**: The main API route had DUPLICATE LLM logic (own `callLLM`, `generateLLMResponse`, `fallbackResponse`) that completely bypassed the RAG pipeline in chat-engine.ts
- **Solution**: Rewrote the file to use `handleChat()` from `@/lib/chat-engine` instead of duplicating LLM logic
- Kept the in-memory session store (not using zep-based session-memory module since zep server is not running)
- Kept the GET health check endpoint (updated to reflect new pipeline info)
- Route now: validates input → validates/creates session ID → gets chat history → calls `handleChat()` → saves exchange → returns response

### Task 2: Update `/src/lib/chat-engine.ts` to use Groq SDK
- **Problem**: Was using `z-ai-web-dev-sdk` for LLM calls which was unreliable and slow
- **Solution**: Replaced with `groq-sdk` package (already installed)
- New lazy-loaded Groq client with `GROQ_API_KEY` env variable
- Uses model `llama-3.3-70b-versatile` with `temperature: 0.2` and `max_tokens: 300`
- Graceful handling when `GROQ_API_KEY` is not set — falls back to knowledge base only
- Kept lazy-loading pattern (no top-level import of Groq)
- Removed old `zaiInstance` and `getLLM()` function

### Task 3: Add `searchWebBroad()` to `/src/lib/tavily-search.ts`
- Added new `searchWebBroad()` function that searches the web WITHOUT the `include_domains` restriction and WITHOUT the `site:hitechfence.com` prefix
- Used for estimation/diameter/calculation queries that need broader web search
- Existing `searchWeb()` function remains unchanged (still scoped to hitechfence.com)

### Task 4: Add `estimation_calc` patterns to `/src/lib/guardrails.ts`
- Added new `InputType` value: `'estimation_calc'`
- Added `ESTIMATION_PATTERNS` array with 4 regex patterns for estimation/calculation queries
- Added estimation pattern check in `classifyInput()` BEFORE the general fencing keywords check
- When detected: returns `{ type: 'estimation_calc', confidence: 0.85, handled: false, detectedProduct }`

### Task 5: Update chat-engine.ts to handle `estimation_calc` type
- Added `estimation_calc` case in `handleChat()` switch statement
- Added new `estimationResponse()` function that:
  1. First gets context from knowledge base (product info)
  2. Then tries Pinecone RAG
  3. Then tries Tavily broad search (`searchWebBroad`) for real-world specs
  4. Combines all context and sends to Groq LLM with system prompt emphasizing concise, technical answers
  5. Falls back to contact info if LLM fails

### Task 6: Update system prompts for conciseness
- Updated RULE 8 from "Be CONCISE" to "Be EXTREMELY CONCISE — answer the intent directly in 1-2 sentences max. No filler, no pleasantries, no 'Based on the context', no 'Here's what I found'. Just the answer."
- Updated user prompts in `generateProductAnswer()` and `recommendationResponse()` to include "Answer in 1-2 sentences max. No preamble. Direct answer only."

---

## Test Results

All API endpoints tested and working:

| Query | Intent | Product | LLM Used | Result |
|-------|--------|---------|----------|--------|
| "hello" | greeting | none | No | ✅ Correct greeting response |
| "what is the wire diameter of chain link fence?" | estimation_calc | Chain Link Fence | Yes | ✅ Correctly classified as estimation_calc |
| "tell me about anti climb fence" | product_inquiry | Anti Climb Fence | Yes | ✅ Correct product info |
| "how much does chain link fence cost?" | price_request | Chain Link Fence | No | ✅ Correct price redirect |
| "calculate how many fence posts I need for 100 meters" | estimation_calc | none | Yes | ✅ Correctly classified as estimation_calc |

- Lint check passes on all modified source files
- No new lint errors introduced
- Health check endpoint returns correct pipeline info
- Graceful degradation when GROQ_API_KEY is not set (falls back to knowledge base)

---

## Files Modified

1. `/src/app/api/chat/route.ts` — Complete rewrite to use `handleChat()` from chat-engine
2. `/src/lib/chat-engine.ts` — Replaced z-ai-web-dev-sdk with Groq SDK, added estimation_calc handling
3. `/src/lib/tavily-search.ts` — Added `searchWebBroad()` function
4. `/src/lib/guardrails.ts` — Added `estimation_calc` InputType and ESTIMATION_PATTERNS, updated RULE 8
