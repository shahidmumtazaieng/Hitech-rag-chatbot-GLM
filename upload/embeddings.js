// Embedding provider selection
// Priority: Ollama > Hugging Face > Local
const USE_OLLAMA = process.env.USE_OLLAMA !== 'false';
const USE_HUGGING_FACE = process.env.HF_API_KEY && !USE_OLLAMA;

let embeddings;

if (USE_OLLAMA) {
  try {
    embeddings = require('./embeddings-ollama');
    console.log('🐳 Using Ollama for embeddings (BGE-M3 via Docker)');
  } catch (error) {
    console.log('⚠️ Ollama not available, checking Hugging Face...');
    if (USE_HUGGING_FACE) {
      embeddings = require('./embeddings-huggingface');
      console.log('🤗 Using Hugging Face for embeddings (BGE-M3 via API)');
    } else {
      console.log('💻 Falling back to local model (@xenova/transformers)');
      embeddings = require('./embeddings-local');
    }
  }
} else if (USE_HUGGING_FACE) {
  embeddings = require('./embeddings-huggingface');
  console.log('🤗 Using Hugging Face for embeddings (BGE-M3 via API)');
} else {
  embeddings = require('./embeddings-local');
  console.log('💻 Using local BGE-M3 model (@xenova/transformers)');
}

module.exports = {
  getEmbedding: embeddings.getEmbedding,
  getEmbeddings: embeddings.getEmbeddings,
  getEmbeddingDimension: embeddings.getEmbeddingDimension,
  preloadModel: embeddings.preloadModel,
};
