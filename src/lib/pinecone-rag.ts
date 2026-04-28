/**
 * Pinecone RAG Service - Vector Store with BGE-M3 Embeddings (API + Local Fallback)
 * 
 * Works with existing Pinecone "hitech" index (1024-dim vectors)
 * Uses embeddings.ts which auto-falls back from HF API to local Xenova/bge-m3
 * 
 * The existing index uses metadata fields: category, content, keywords, title, urls
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { getEmbedding, getEmbeddings } from './embeddings';

// ============================================
// Configuration
// ============================================

const PINECONE_API_KEY = process.env.PINECONE_API_KEY;
const PINECONE_INDEX_NAME = process.env.PINECONE_INDEX_NAME || 'hitech';
const PINECONE_HOST = process.env.PINECONE_HOST;

const MIN_SIMILARITY_SCORE = 0.40; // Threshold for relevance
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

// ============================================
// Types
// ============================================

export interface RAGSearchResult {
  id: string;
  score: number;
  content: string;
  title: string;
  url: string;
  category: string;
  keywords: string;
}

// ============================================
// Pinecone Client
// ============================================

let pineconeClient: Pinecone | null = null;
let pineconeIndex: ReturnType<Pinecone['index']> | null = null;
let initPromise: Promise<ReturnType<Pinecone['index']>> | null = null;
let pineconeFailed = false;
let pineconeFailedAt = 0;
const PINECONE_RETRY_COOLDOWN_MS = 5 * 60 * 1000; // 5 min cooldown after failure

// Failure cache: after first init failure, skip retries for a cooldown period
let _pineconeFailedAt: number | null = null;
const PINECONE_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

function isPineconeInCooldown(): boolean {
  if (_pineconeFailedAt === null) return false;
  if (Date.now() - _pineconeFailedAt > PINECONE_COOLDOWN_MS) {
    // Cooldown expired, allow retry
    _pineconeFailedAt = null;
    return false;
  }
  return true;
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function initPinecone(retries = MAX_RETRIES): Promise<ReturnType<Pinecone['index']>> {
  if (!PINECONE_API_KEY) {
    console.warn('[Pinecone] API key not set, skipping initialization');
    // Set failure state so we don't retry on every request
    _pineconeFailedAt = Date.now();
    throw new Error('PINECONE_API_KEY is not set');
  }

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      pineconeClient = new Pinecone({ apiKey: PINECONE_API_KEY });
      pineconeIndex = PINECONE_HOST
        ? pineconeClient.index(PINECONE_INDEX_NAME, PINECONE_HOST)
        : pineconeClient.index(PINECONE_INDEX_NAME);

      const stats = await pineconeIndex.describeIndexStats();
      console.log(`[Pinecone] Connected. Index "${PINECONE_INDEX_NAME}" has ${stats.totalRecordCount} records`);
      // Clear failure state on success
      _pineconeFailedAt = null;
      return pineconeIndex;
    } catch (error: unknown) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`[Pinecone] Init attempt ${attempt}/${retries} failed:`, lastError.message);
      if (attempt < retries) await sleep(RETRY_DELAY_MS);
    }
  }
  // Set failure state to prevent repeated retries
  _pineconeFailedAt = Date.now();
  throw new Error(`Pinecone init failed after ${retries} attempts: ${lastError?.message}`);
}

async function ensurePinecone(): Promise<ReturnType<Pinecone['index']>> {
  if (pineconeIndex) return pineconeIndex;

  // If Pinecone is in cooldown from a recent failure, skip init entirely
  if (isPineconeInCooldown()) {
    throw new Error('Pinecone is in cooldown after a recent init failure');
  }

  if (!initPromise) {
    initPromise = initPinecone().catch(err => {
      const errMsg = err instanceof Error ? err.message : String(err);
      // Only log full stack trace for unexpected errors
      if (!errMsg.includes('PINECONE_API_KEY') && !errMsg.includes('cooldown')) {
        console.error('[Pinecone] Init failed:', err);
      }
      initPromise = null;
      // _pineconeFailedAt is already set in initPinecone
      throw err;
    });
  }
  return initPromise;
}

// ============================================
// Similarity Search (RAG Retrieval)
// ============================================

export async function searchSimilar(
  query: string,
  topK = 5
): Promise<RAGSearchResult[]> {
  try {
    // Quick check: if in cooldown, return empty immediately
    if (isPineconeInCooldown()) {
      return [];
    }

    const index = await ensurePinecone();

    // Use unified getEmbedding which auto-falls back from API to local model
    const queryEmbedding = await Promise.race([
      getEmbedding(query),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Embedding timeout')), 15000))
    ]);

    const results = await Promise.race([
      index.query({
        vector: queryEmbedding,
        topK: Math.min(topK * 2, 20),
        includeMetadata: true,
        includeValues: false
      }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Pinecone query timeout')), 15000))
    ]);

    // Map Pinecone results to our format
    const filtered = (results.matches || [])
      .filter((match: { score?: number }) => (match.score || 0) >= MIN_SIMILARITY_SCORE)
      .slice(0, topK)
      .map((match: { id: string; score?: number; metadata?: Record<string, string> }) => ({
        id: match.id,
        score: match.score || 0,
        content: (match.metadata?.content as string) || (match.metadata?.text as string) || '',
        title: (match.metadata?.title as string) || '',
        url: (match.metadata?.urls as string) || (match.metadata?.url as string) || '',
        category: (match.metadata?.category as string) || '',
        keywords: (match.metadata?.keywords as string) || '',
      }));

    console.log(`[Pinecone] Query: "${query.substring(0, 50)}..." → ${filtered.length} results (score ≥ ${MIN_SIMILARITY_SCORE})`);
    return filtered;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    // Only log unexpected errors (suppress noisy API-key/cooldown warnings)
    if (!msg.includes('cooldown') && !msg.includes('PINECONE_API_KEY')) {
      console.error('[Pinecone] Search error:', msg);
    }
    return []; // Return empty results instead of throwing to prevent server crash
  }
}

// ============================================
// Document Ingestion (for seeding)
// ============================================

export async function ingestDocuments(
  docs: Array<{
    id: string;
    content: string;
    title?: string;
    url?: string;
    category?: string;
    keywords?: string;
  }>
): Promise<number> {
  const index = await ensurePinecone();

  const batchSize = 5;
  const records: {
    id: string;
    values: number[];
    metadata: Record<string, string>;
  }[] = [];

  for (let i = 0; i < docs.length; i += batchSize) {
    const batch = docs.slice(i, i + batchSize);
    try {
      // Use unified getEmbeddings which auto-falls back
      const texts = batch.map(doc =>
        `Represent this sentence for searching relevant passages: ${doc.content}`
      );
      const embeddings = await getEmbeddings(texts);

      for (let j = 0; j < batch.length; j++) {
        const vector = embeddings[j];
        if (Array.isArray(vector) && vector.length === 1024) {
          records.push({
            id: batch[j].id,
            values: vector,
            metadata: {
              content: batch[j].content.slice(0, 2000),
              title: batch[j].title || '',
              urls: batch[j].url || '',
              category: batch[j].category || '',
              keywords: batch[j].keywords || '',
            }
          });
        }
      }
      console.log(`[Pinecone] Embedded ${Math.min(i + batchSize, docs.length)}/${docs.length}`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`[Pinecone] Batch error:`, msg);
    }

    // Rate limit delay
    if (i + batchSize < docs.length) {
      await sleep(300);
    }
  }

  // Upsert to Pinecone
  const upsertBatchSize = 100;
  for (let i = 0; i < records.length; i += upsertBatchSize) {
    const batch = records.slice(i, i + upsertBatchSize);
    try {
      await index.upsert(batch);
      console.log(`[Pinecone] Upserted ${Math.min(i + upsertBatchSize, records.length)}/${records.length}`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`[Pinecone] Upsert error:`, msg);
    }
  }

  return records.length;
}

// ============================================
// Index Stats
// ============================================

export async function getIndexStats(): Promise<{ totalRecords: number }> {
  try {
    if (isPineconeInCooldown()) return { totalRecords: 0 };
    const index = await ensurePinecone();
    const stats = await index.describeIndexStats();
    return { totalRecords: stats.totalRecordCount || 0 };
  } catch {
    return { totalRecords: 0 };
  }
}

export async function deleteAllRecords(): Promise<void> {
  try {
    if (isPineconeInCooldown()) return;
    const index = await ensurePinecone();
    await index.deleteAll();
    console.log('[Pinecone] All records deleted');
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[Pinecone] deleteAllRecords error:', msg);
  }
}
