/**
 * Hugging Face Inference API - BGE-M3 Embeddings
 * Used for Vercel deployment (Ollama not available on serverless)
 * 
 * Get free API key: https://huggingface.co/settings/tokens
 */

const axios = require('axios');

const HF_API_KEY = process.env.HF_API_KEY;
const HF_EMBEDDING_MODEL = process.env.HF_EMBEDDING_MODEL || 'BAAI/bge-m3';
const HF_API_URL = `https://api-inference.huggingface.co/pipeline/feature-extraction/${HF_EMBEDDING_MODEL}`;

// BGE-M3 embedding dimension
const EMBEDDING_DIMENSION = 1024;

/**
 * Get embedding for a single text using Hugging Face API
 */
async function getEmbedding(text) {
  if (!HF_API_KEY) {
    throw new Error('HF_API_KEY environment variable is required for Hugging Face embeddings');
  }

  try {
    // BGE-M3 expects retrieval prefix for search queries
    const input = text.startsWith('Represent this sentence') 
      ? text 
      : `Represent this sentence for searching relevant passages: ${text}`;

    const response = await axios.post(
      HF_API_URL,
      {
        inputs: input,
        options: {
          wait_for_model: true
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${HF_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000 // 30 second timeout
      }
    );

    // Hugging Face returns array of embeddings
    const embedding = response.data[0] || response.data;
    
    if (!Array.isArray(embedding)) {
      throw new Error('Invalid embedding response from Hugging Face');
    }

    return embedding;
  } catch (error) {
    console.error('❌ Hugging Face embedding error:', error.response?.data || error.message);
    throw new Error(`Embedding failed: ${error.message}`);
  }
}

/**
 * Get embeddings for multiple texts
 */
async function getEmbeddings(texts) {
  if (!HF_API_KEY) {
    throw new Error('HF_API_KEY environment variable is required');
  }

  try {
    // Process in batches (HF API has payload limits)
    const batchSize = 10;
    const allEmbeddings = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      
      // Format texts with retrieval prefix
      const formattedTexts = batch.map(text => 
        `Represent this sentence for searching relevant passages: ${text}`
      );

      const response = await axios.post(
        HF_API_URL,
        {
          inputs: formattedTexts,
          options: {
            wait_for_model: true
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${HF_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const embeddings = Array.isArray(response.data[0]) 
        ? response.data 
        : [response.data];

      allEmbeddings.push(...embeddings);
    }

    return allEmbeddings;
  } catch (error) {
    console.error('❌ Hugging Face batch embedding error:', error.response?.data || error.message);
    throw new Error(`Batch embedding failed: ${error.message}`);
  }
}

/**
 * Get embedding dimension
 */
function getEmbeddingDimension() {
  return EMBEDDING_DIMENSION;
}

/**
 * Preload model (no-op for Hugging Face API)
 */
async function preloadModel() {
  console.log('ℹ️ Hugging Face API - no preload needed');
  return true;
}

// Test on startup
if (require.main === module) {
  (async () => {
    try {
      console.log('🧪 Testing Hugging Face BGE-M3 embeddings...');
      const embedding = await getEmbedding('Test sentence');
      console.log(`✅ Success! Dimension: ${embedding.length}`);
      console.log(`✅ First 5 values: ${embedding.slice(0, 5).join(', ')}...`);
    } catch (error) {
      console.error('❌ Test failed:', error.message);
      process.exit(1);
    }
  })();
}

module.exports = {
  getEmbedding,
  getEmbeddings,
  getEmbeddingDimension,
  preloadModel,
};
