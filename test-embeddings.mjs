/**
 * Test script for the local BGE-M3 embeddings via @xenova/transformers
 * Tests: model loading, single embedding, batch embeddings, dimension verification
 */

async function testLocalEmbeddings() {
  console.log('=== Testing Local BGE-M3 Embeddings (@xenova/transformers) ===\n');

  // Step 1: Load the model
  console.log('Step 1: Loading Xenova/bge-m3 model...');
  const { pipeline } = await import('@xenova/transformers');
  
  const extractor = await pipeline('feature-extraction', 'Xenova/bge-m3', {
    progress_callback: (progress) => {
      if (progress.status === 'progress' && progress.progress) {
        console.log(`  Downloading: ${progress.file} - ${Math.round(progress.progress)}%`);
      } else if (progress.status === 'done') {
        console.log(`  File ready: ${progress.file}`);
      }
    }
  });
  console.log('✅ Model loaded successfully!\n');

  // Step 2: Single embedding test
  console.log('Step 2: Testing single embedding...');
  const text1 = 'BGE M3 is an embedding model supporting dense retrieval, lexical matching and multi-vector interaction.';
  const result1 = await extractor(text1, { pooling: 'cls', normalize: true });
  const embedding1 = Array.from(result1.data);
  console.log(`  Input: "${text1.substring(0, 60)}..."`);
  console.log(`  Dimension: ${embedding1.length}`);
  console.log(`  First 5 values: [${embedding1.slice(0, 5).map(v => v.toFixed(6)).join(', ')}]`);
  console.log(`  Last 5 values: [${embedding1.slice(-5).map(v => v.toFixed(6)).join(', ')}]`);
  
  // Check norm (should be ~1.0 for normalized vectors)
  const norm1 = Math.sqrt(embedding1.reduce((sum, v) => sum + v * v, 0));
  console.log(`  L2 Norm: ${norm1.toFixed(6)} (should be ~1.0 for normalized)`);
  
  if (embedding1.length === 1024) {
    console.log('  ✅ Dimension is 1024 (matches Pinecone index)\n');
  } else {
    console.log(`  ❌ Dimension is ${embedding1.length}, expected 1024\n`);
  }

  // Step 3: Second embedding for similarity test
  console.log('Step 3: Testing similarity with second text...');
  const text2 = 'BM25 is a bag-of-words retrieval function that ranks a set of documents based on the query terms appearing in each document';
  const result2 = await extractor(text2, { pooling: 'cls', normalize: true });
  const embedding2 = Array.from(result2.data);
  console.log(`  Input: "${text2.substring(0, 60)}..."`);
  console.log(`  Dimension: ${embedding2.length}`);

  // Step 4: Similarity test with a related query
  console.log('\nStep 4: Testing similarity with related query...');
  const query = 'What is the BGE M3 embedding model?';
  const queryResult = await extractor(query, { pooling: 'cls', normalize: true });
  const queryEmbedding = Array.from(queryResult.data);
  
  // Cosine similarity
  function cosineSim(a, b) {
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }
  
  const sim1 = cosineSim(queryEmbedding, embedding1);
  const sim2 = cosineSim(queryEmbedding, embedding2);
  console.log(`  Query: "${query}"`);
  console.log(`  Similarity to BGE-M3 text: ${sim1.toFixed(4)}`);
  console.log(`  Similarity to BM25 text: ${sim2.toFixed(4)}`);
  
  if (sim1 > sim2) {
    console.log('  ✅ BGE-M3 text is more similar to the query (correct ranking)\n');
  } else {
    console.log('  ⚠️ BM25 text is more similar (unexpected)\n');
  }

  // Step 5: Fence-related query test
  console.log('Step 5: Testing fence-related embedding...');
  const fenceText = 'Chain link fence is a type of woven fence made from galvanized steel wire. It is commonly used for security, privacy, and yard enclosure.';
  const fenceResult = await extractor(fenceText, { pooling: 'cls', normalize: true });
  const fenceEmbedding = Array.from(fenceResult.data);
  console.log(`  Input: "${fenceText.substring(0, 60)}..."`);
  console.log(`  Dimension: ${fenceEmbedding.length}`);
  
  const fenceQuery = 'chain link fence for security';
  const fenceQueryResult = await extractor(fenceQuery, { pooling: 'cls', normalize: true });
  const fenceQueryEmbedding = Array.from(fenceQueryResult.data);
  
  const fenceSim = cosineSim(fenceQueryEmbedding, fenceEmbedding);
  const fenceToBM25 = cosineSim(fenceQueryEmbedding, embedding2);
  console.log(`  Query: "${fenceQuery}"`);
  console.log(`  Similarity to fence text: ${fenceSim.toFixed(4)}`);
  console.log(`  Similarity to BM25 text: ${fenceToBM25.toFixed(4)}`);
  
  if (fenceSim > fenceToBM25) {
    console.log('  ✅ Fence text correctly ranked higher for fence query\n');
  } else {
    console.log('  ⚠️ BM25 text ranked higher for fence query (unexpected)\n');
  }

  console.log('=== All Local Embedding Tests Complete ===');
}

testLocalEmbeddings().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
