/**
 * Hitech Steel Industries - Pinecone Vector Store
 * Optimized for concise RAG: smaller chunks, score threshold, topK=3 default
 * Added: retry logic, lower threshold, timeout handling, connection health check
 */

const { Pinecone } = require('@pinecone-database/pinecone');
const { getEmbedding, getEmbeddings, getEmbeddingDimension } = require('./embeddings');

// ============================================
// Configuration
// ============================================

const PINECONE_API_KEY = process.env.PINECONE_API_KEY;
const PINECONE_INDEX_NAME = process.env.PINECONE_INDEX_NAME || 'hitech-steel-rag';
const PINECONE_HOST = process.env.PINECONE_HOST;

// Smaller chunks for better retrieval granularity (100-150 tokens)
const CHUNK_SIZE = 600;
const CHUNK_OVERLAP = 100;

// Minimum similarity score – lowered to 0.55 for better recall on simple queries
const MIN_SIMILARITY_SCORE = 0.55;

// Retry settings
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;
const INIT_RETRIES = 3;

// ============================================
// Pinecone Client Initialization (with retry)
// ============================================

let pineconeClient = null;
let pineconeIndex = null;
let initPromise = null;

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function initPinecone(retries = INIT_RETRIES) {
  if (!PINECONE_API_KEY) {
    throw new Error('PINECONE_API_KEY is not set in environment variables');
  }

  let lastError = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      pineconeClient = new Pinecone({
        apiKey: PINECONE_API_KEY,
      });

      if (PINECONE_HOST) {
        pineconeIndex = pineconeClient.index(PINECONE_INDEX_NAME, PINECONE_HOST);
      } else {
        pineconeIndex = pineconeClient.index(PINECONE_INDEX_NAME);
      }

      // Test connection by fetching stats
      const stats = await pineconeIndex.describeIndexStats();
      console.log(`✅ Pinecone connected. Index "${PINECONE_INDEX_NAME}" has ${stats.totalRecordCount} records`);
      return pineconeIndex;
    } catch (error) {
      lastError = error;
      console.error(`❌ Pinecone initialization attempt ${attempt}/${retries} failed:`, error.message);
      if (attempt < retries) {
        await sleep(RETRY_DELAY_MS);
      }
    }
  }
  throw new Error(`Failed to initialize Pinecone after ${retries} attempts: ${lastError.message}`);
}

// Lazy initialization – only when needed
async function ensurePinecone() {
  if (pineconeIndex) return pineconeIndex;
  if (!initPromise) {
    initPromise = initPinecone().catch(err => {
      console.error('Pinecone initialization failed:', err.message);
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

// ============================================
// Text Splitting (Recursive Character Text Splitter)
// ============================================

function recursiveCharacterTextSplit(text, chunkSize = CHUNK_SIZE, chunkOverlap = CHUNK_OVERLAP) {
  const separators = ['\n\n', '\n', '. ', '! ', '? ', ' ', ''];
  const chunks = [];
  
  function splitRecursive(currentText, separatorIndex) {
    if (currentText.length <= chunkSize) {
      if (currentText.trim()) chunks.push(currentText.trim());
      return;
    }
    
    const separator = separators[separatorIndex] || '';
    
    if (separator === '') {
      // Final fallback: split by character
      for (let i = 0; i < currentText.length; i += chunkSize - chunkOverlap) {
        const chunk = currentText.slice(i, i + chunkSize);
        if (chunk.trim()) chunks.push(chunk.trim());
      }
      return;
    }
    
    const parts = currentText.split(separator);
    let currentChunk = '';
    
    for (const part of parts) {
      const partWithSep = part + separator;
      if ((currentChunk + partWithSep).length <= chunkSize) {
        currentChunk += partWithSep;
      } else {
        if (currentChunk.trim()) chunks.push(currentChunk.trim());
        currentChunk = partWithSep;
      }
    }
    if (currentChunk.trim()) chunks.push(currentChunk.trim());
  }
  
  splitRecursive(text, 0);
  
  // Add overlap to consecutive chunks (except first)
  if (chunks.length > 1 && chunkOverlap > 0) {
    const overlapped = [chunks[0]];
    for (let i = 1; i < chunks.length; i++) {
      const prevChunk = chunks[i - 1];
      const overlapText = prevChunk.slice(-chunkOverlap);
      overlapped.push(overlapText + chunks[i]);
    }
    return overlapped;
  }
  return chunks;
}

// ============================================
// Document Ingestion
// ============================================

async function ingestDocument(content, metadata = {}) {
  const index = await ensurePinecone();
  const chunks = recursiveCharacterTextSplit(content);
  console.log(`📄 Split document into ${chunks.length} chunks (size ~${CHUNK_SIZE} chars)`);

  if (chunks.length === 0) throw new Error('No content chunks generated');

  const batchSize = 10;
  const records = [];

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const embeddings = await getEmbeddings(batch);
    for (let j = 0; j < batch.length; j++) {
      const chunkId = `${metadata.source || 'doc'}_${Date.now()}_${i + j}`;
      records.push({
        id: chunkId,
        values: embeddings[j],
        metadata: {
          ...metadata,
          chunkIndex: i + j,
          text: batch[j].slice(0, 2000)
        }
      });
    }
    console.log(`✅ Generated embeddings for batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunks.length / batchSize)}`);
  }

  const upsertBatchSize = 100;
  for (let i = 0; i < records.length; i += upsertBatchSize) {
    const batch = records.slice(i, i + upsertBatchSize);
    await index.upsert(batch);
    console.log(`✅ Upserted batch ${Math.floor(i / upsertBatchSize) + 1}/${Math.ceil(records.length / upsertBatchSize)}`);
  }

  console.log(`🎉 Successfully ingested ${records.length} chunks to Pinecone`);
  return records.length;
}

async function ingestText(text, metadata = {}) {
  return ingestDocument(text, metadata);
}

async function ingestDocuments(texts, metadatas = [], options = {}) {
  const index = await ensurePinecone();
  if (texts.length !== metadatas.length && metadatas.length > 0) {
    throw new Error('texts and metadatas arrays must have the same length');
  }

  console.log(`📦 Processing ${texts.length} documents for ingestion...`);
  const records = [];
  const batchSize = 10;

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const batchMetadata = metadatas.slice(i, i + batchSize);
    const embeddings = await getEmbeddings(batch);
    for (let j = 0; j < batch.length; j++) {
      const globalIndex = i + j;
      const chunkId = `kb_${Date.now()}_${globalIndex}`;
      records.push({
        id: chunkId,
        values: embeddings[j],
        metadata: {
          ...batchMetadata[j],
          text: batch[j].slice(0, 2000),
          chunkIndex: globalIndex
        }
      });
    }
    console.log(`✅ Generated embeddings: ${Math.min(i + batchSize, texts.length)}/${texts.length}`);
  }

  const upsertBatchSize = 100;
  for (let i = 0; i < records.length; i += upsertBatchSize) {
    const batch = records.slice(i, i + upsertBatchSize);
    await index.upsert(batch);
    console.log(`✅ Upserted: ${Math.min(i + upsertBatchSize, records.length)}/${records.length}`);
  }

  console.log(`🎉 Successfully ingested ${records.length} chunks`);
  return { chunksIngested: records.length, records };
}

async function deleteAll() {
  const index = await ensurePinecone();
  console.log('🗑 Deleting all records from index...');
  await index.deleteAll();
  console.log('✅ All records deleted');
}

// ============================================
// Similarity Search with Score Filtering & Retry
// ============================================

/**
 * Search for similar documents with automatic retry on timeout/network errors
 */
async function searchSimilar(query, topK = 3, filter = {}) {
  const index = await ensurePinecone();
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const queryEmbedding = await getEmbedding(query);
      const searchOptions = {
        vector: queryEmbedding,
        topK: Math.min(topK * 2, 10), // fetch extra to allow filtering
        includeMetadata: true,
        includeValues: false
      };
      if (Object.keys(filter).length > 0) searchOptions.filter = filter;

      const results = await index.query(searchOptions);
      
      // Filter by minimum score and take only topK
      const filtered = results.matches
        .filter(match => match.score >= MIN_SIMILARITY_SCORE)
        .slice(0, topK)
        .map(match => ({
          id: match.id,
          score: match.score,
          pageContent: match.metadata?.text || '',
          metadata: { ...match.metadata, score: match.score }
        }));

      console.log(`🔍 Query: "${query.substring(0, 50)}..." → Found ${filtered.length} relevant docs (score ≥ ${MIN_SIMILARITY_SCORE})`);
      return filtered;
    } catch (error) {
      lastError = error;
      const isRetryable = error.message?.includes('timeout') || 
                          error.message?.includes('network') ||
                          error.message?.includes('ECONNRESET') ||
                          error.cause?.code === 'UND_ERR_CONNECT_TIMEOUT';
      
      if (isRetryable && attempt < MAX_RETRIES) {
        console.log(`⚠️ Pinecone attempt ${attempt + 1}/${MAX_RETRIES + 1} failed (${error.message}). Retrying in ${RETRY_DELAY_MS}ms...`);
        await sleep(RETRY_DELAY_MS);
        continue;
      }
      // Non-retryable or out of retries
      console.error('❌ Search error after retries:', error.message);
      throw error;
    }
  }
  throw lastError;
}

// ============================================
// Index Management
// ============================================

async function deleteAllRecords() {
  return deleteAll();
}

async function deleteByFilter(filter) {
  const index = await ensurePinecone();
  await index.deleteMany({ filter });
  console.log('🗑️ Records deleted by filter');
}

async function getIndexStats() {
  const index = await ensurePinecone();
  return await index.describeIndexStats();
}

// ============================================
// Web Scraping Support (unchanged but with error handling)
// ============================================

async function ingestWebpage(url, metadata = {}) {
  const axios = require('axios');
  try {
    console.log(`🌐 Fetching webpage: ${url}`);
    const response = await axios.get(url, {
      timeout: 30000,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    const text = response.data
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return await ingestDocument(text, { ...metadata, source: url, fetchedAt: new Date().toISOString() });
  } catch (error) {
    console.error(`❌ Failed to fetch webpage ${url}:`, error.message);
    throw error;
  }
}

async function ingestFromSitemap(sitemapUrl) {
  const axios = require('axios');
  const { parseStringPromise } = require('xml2js');
  try {
    console.log(`🗺️ Fetching sitemap: ${sitemapUrl}`);
    const response = await axios.get(sitemapUrl, { timeout: 30000 });
    const parsed = await parseStringPromise(response.data);
    const urls = [];
    if (parsed.sitemapindex) {
      for (const sitemap of parsed.sitemapindex.sitemap || []) {
        const subUrls = await ingestFromSitemap(sitemap.loc[0]);
        urls.push(...subUrls);
      }
    }
    if (parsed.urlset) {
      for (const url of parsed.urlset.url || []) urls.push(url.loc[0]);
    }
    console.log(`📋 Found ${urls.length} URLs in sitemap`);
    const results = [];
    for (const url of urls) {
      try {
        const chunks = await ingestWebpage(url, { sourceType: 'wordpress' });
        results.push({ url, chunks, success: true });
      } catch (error) {
        results.push({ url, error: error.message, success: false });
      }
      await sleep(1000); // rate limiting
    }
    return results;
  } catch (error) {
    console.error('❌ Sitemap processing error:', error.message);
    throw error;
  }
}

module.exports = {
  initPinecone,
  ingestDocument,
  ingestDocuments,
  ingestText,
  ingestWebpage,
  ingestFromSitemap,
  searchSimilar,
  deleteAllRecords,
  deleteAll,
  deleteByFilter,
  getIndexStats,
  recursiveCharacterTextSplit,
  MIN_SIMILARITY_SCORE,
};