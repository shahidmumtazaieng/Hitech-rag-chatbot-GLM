/**
 * Tavily Web Search - Fallback for RAG retrieval
 * Used when Pinecone doesn't find relevant results
 */

const TAVILY_API_KEY = process.env.TAVILY_API_KEY;
const TAVILY_API_URL = 'https://api.tavily.com/search';

export interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

/**
 * Search the web using Tavily API - scoped to hitechfence.com
 */
export async function searchWeb(
  query: string,
  options?: { includeRawContent?: boolean; maxResults?: number }
): Promise<TavilySearchResult[]> {
  if (!TAVILY_API_KEY) {
    console.warn('[Tavily] API key not set, skipping web search');
    return [];
  }

  try {
    const response = await fetch(TAVILY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: TAVILY_API_KEY,
        query: `${query} site:hitechfence.com`,
        search_depth: 'advanced',
        include_answer: false,
        include_raw_content: options?.includeRawContent || false,
        max_results: options?.maxResults || 3,
        include_domains: ['hitechfence.com'],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Tavily API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const results: TavilySearchResult[] = (data.results || []).map(
      (r: { title?: string; url?: string; content?: string; score?: number }) => ({
        title: r.title || '',
        url: r.url || '',
        content: r.content || '',
        score: r.score || 0,
      })
    );

    console.log(`[Tavily] Query: "${query.substring(0, 50)}..." → ${results.length} results (scoped)`);
    return results;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[Tavily] Search error:', msg);
    return [];
  }
}

/**
 * Search the web using Tavily API - broad search (NOT scoped to hitechfence.com)
 * Used for estimation/diameter/calculation queries that need broader web search
 * for real-world specs and technical data.
 */
export async function searchWebBroad(
  query: string,
  options?: { includeRawContent?: boolean; maxResults?: number }
): Promise<TavilySearchResult[]> {
  if (!TAVILY_API_KEY) {
    console.warn('[Tavily] API key not set, skipping broad web search');
    return [];
  }

  try {
    const response = await fetch(TAVILY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: TAVILY_API_KEY,
        query: `${query} fencing specifications`,
        search_depth: 'advanced',
        include_answer: false,
        include_raw_content: options?.includeRawContent || false,
        max_results: options?.maxResults || 3,
        // No include_domains restriction — broad web search
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Tavily API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const results: TavilySearchResult[] = (data.results || []).map(
      (r: { title?: string; url?: string; content?: string; score?: number }) => ({
        title: r.title || '',
        url: r.url || '',
        content: r.content || '',
        score: r.score || 0,
      })
    );

    console.log(`[Tavily] Broad Query: "${query.substring(0, 50)}..." → ${results.length} results (broad)`);
    return results;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[Tavily] Broad search error:', msg);
    return [];
  }
}
