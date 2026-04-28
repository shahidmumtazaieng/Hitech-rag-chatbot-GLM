/**
 * Hitech Steel Industries - Ollama Embeddings Module
 * Uses BGE-M3 model via Ollama Docker container
 * Faster than local model loading, uses GPU if available
 */

const axios = require('axios');

// ============================================
// Configuration
// ============================================

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_EMBEDDING_MODEL || 'bge-m3';
const EMBEDDING_DIMENSION = 1024;

// ============================================
// Embedding Functions
// ============================================

/**
 * Get embedding for a single text via Ollama API
 */
async function getEmbedding(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('Text must be a non-empty string');
  }

  try {
    // Add prefix for retrieval tasks (recommended for BGE-M3)
    const prefixedText = `Represent this sentence for searching relevant passages: ${text.trim()}`;

    const response = await axios.post(`${OLLAMA_URL}/api/embeddings`, {
      model: OLLAMA_MODEL,
      prompt: prefixedText
    });

    const embedding = response.data.embedding;

    if (!embedding || embedding.length !== EMBEDDING_DIMENSION) {
      console.warn(`Unexpected embedding dimension: ${embedding?.length}, expected ${EMBEDDING_DIMENSION}`);
    }

    return embedding;
  } catch (error) {
    console.error('Ollama embedding error:', error.message);
    throw error;
  }
}

/**
 * Get embeddings for multiple texts (batch processing)
 */
async function getEmbeddings(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    throw new Error('Texts must be a non-empty array');
  }

  const embeddings = [];

  console.log(`🔄 Generating embeddings for ${texts.length} texts via Ollama...`);

  // Process sequentially to avoid overwhelming Ollama
  for (let i = 0; i < texts.length; i++) {
    try {
      const embedding = await getEmbedding(texts[i]);
      embeddings.push(embedding);

      if ((i + 1) % 10 === 0 || i === texts.length - 1) {
        console.log(`  Progress: ${i + 1}/${texts.length}`);
      }
    } catch (error) {
      console.error(`Failed to generate embedding for text ${i}:`, error.message);
      // Return zero vector as fallback
      embeddings.push(new Array(EMBEDDING_DIMENSION).fill(0));
    }
  }

  return embeddings;
}

/**
 * Get embedding dimension
 */
function getEmbeddingDimension() {
  return EMBEDDING_DIMENSION;
}

/**
 * Check if Ollama is available
 */
async function isOllamaAvailable() {
  try {
    const response = await axios.get(`${OLLAMA_URL}/api/tags`, { timeout: 5000 });
    const models = response.data.models || [];
    const hasModel = models.some(m => m.name.includes(OLLAMA_MODEL));
    
    if (hasModel) {
      console.log(`✅ Ollama available with model: ${OLLAMA_MODEL}`);
      return true;
    } else {
      console.warn(`⚠️ Ollama available but model ${OLLAMA_MODEL} not found`);
      console.log(`   Available models: ${models.map(m => m.name).join(', ')}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Ollama not available at ${OLLAMA_URL}:`, error.message);
    return false;
  }
}

/**
 * Check if model is loaded (always true for Ollama)
 */
function isModelLoaded() {
  return true; // Ollama handles model loading
}

/**
 * Preload model (pull from Ollama if needed)
 */
async function preloadModel() {
  try {
    const available = await isOllamaAvailable();
    if (available) {
      console.log(`✅ BGE-M3 model ready in Ollama`);
      return true;
    } else {
      console.error('❌ BGE-M3 model not available in Ollama');
      console.log('   Run: docker exec ollama ollama pull bge-m3');
      return false;
    }
  } catch (error) {
    return false;
  }
}

// ============================================
// Exports
// ============================================

module.exports = {
  getEmbedding,
  getEmbeddings,
  getEmbeddingDimension,
  isModelLoaded,
  preloadModel,
  isOllamaAvailable,
  EMBEDDING_DIMENSION,
};
