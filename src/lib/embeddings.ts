/**
 * Embedding Service - HuggingFace Inference API
 * 
 * Uses HuggingFace Inference API (BGE-M3, 1024-dim) for embeddings.
 * Local @xenova/transformers is NOT used in server environment (causes Node.js crashes).
 * 
 * Produces 1024-dimensional vectors matching the Pinecone index.
 */

import { HfInference } from '@huggingface/inference';

const HF_API_KEY = process.env.HF_API_KEY;
const HF_EMBEDDING_MODEL = process.env.HF_EMBEDDING_MODEL || 'BAAI/bge-m3';

export const EMBEDDING_DIMENSION = 1024;

// ============================================
// HuggingFace Inference API
// ============================================

let hfClient: HfInference | null = null;

function getHfClient(): HfInference {
  if (!hfClient) {
    if (!HF_API_KEY) throw new Error('HF_API_KEY is required');
    hfClient = new HfInference(HF_API_KEY);
  }
  return hfClient;
}

/**
 * Get embedding using HuggingFace Inference API (BGE-M3, 1024-dim)
 * Primary method for Pinecone RAG queries
 */
export async function getEmbeddingFromAPI(text: string): Promise<number[]> {
  const hf = getHfClient();

  const input = `Represent this sentence for searching relevant passages: ${text}`;
  const result = await hf.featureExtraction({
    model: HF_EMBEDDING_MODEL,
    inputs: input,
  });

  if (Array.isArray(result)) {
    if (Array.isArray(result[0])) {
      return result[0] as number[];
    }
    return result as number[];
  }

  throw new Error('Unexpected embedding response format from HF API');
}

/**
 * Get embeddings for multiple texts in batches via HF API
 */
export async function getEmbeddingsFromAPI(texts: string[]): Promise<number[][]> {
  const hf = getHfClient();
  const batchSize = 5;
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const formattedTexts = batch.map(t =>
      `Represent this sentence for searching relevant passages: ${t}`
    );

    try {
      const batchPromises = formattedTexts.map(text =>
        hf.featureExtraction({
          model: HF_EMBEDDING_MODEL,
          inputs: text,
        })
      );

      const results = await Promise.all(batchPromises);

      for (const result of results) {
        if (Array.isArray(result)) {
          if (Array.isArray(result[0])) {
            allEmbeddings.push(result[0] as number[]);
          } else {
            allEmbeddings.push(result as number[]);
          }
        }
      }

      console.log(`[Embeddings] HF API: ${Math.min(i + batchSize, texts.length)}/${texts.length}`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`[Embeddings] Batch error:`, msg);
      // Fallback to individual
      for (const text of batch) {
        try {
          const emb = await getEmbeddingFromAPI(text);
          allEmbeddings.push(emb);
        } catch {
          console.error('[Embeddings] Skipping failed embedding');
        }
      }
    }

    if (i + batchSize < texts.length) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  return allEmbeddings;
}

// ============================================
// Unified API
// ============================================

/**
 * Get embedding - uses HuggingFace Inference API only
 */
export async function getEmbedding(text: string): Promise<number[]> {
  return await getEmbeddingFromAPI(text);
}

/**
 * Get embeddings for multiple texts
 */
export async function getEmbeddings(texts: string[]): Promise<number[][]> {
  return await getEmbeddingsFromAPI(texts);
}

// ============================================
// Utility Functions
// ============================================

/**
 * Cosine similarity between two vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dotProduct / denom;
}

/**
 * Check if the local model is loaded and ready (always false in server)
 */
export function isLocalModelReady(): boolean {
  return false;
}

/**
 * Get embedding source info (for debugging/logging)
 */
export function getEmbeddingStatus(): { apiAvailable: boolean; localReady: boolean; localLoading: boolean } {
  return {
    apiAvailable: !!HF_API_KEY,
    localReady: false,
    localLoading: false,
  };
}
