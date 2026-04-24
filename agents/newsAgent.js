/**
 * Agent 1: News Browser
 * Uses Claude with the web_search tool to find the top 5 trending news stories.
 * Claude handles the search autonomously and returns structured JSON.
 */

const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// System prompt tells Claude exactly what format to return
const SYSTEM_PROMPT = `You are a professional news research agent. Your job is to find the top 5 trending news stories happening RIGHT NOW today.

Use the web_search tool to search for current trending news. After gathering results, return ONLY a valid JSON array — no markdown, no backticks, no explanation. Just raw JSON.

Each item in the array must have exactly these fields:
{
  "title": "The full headline",
  "summary": "2-3 sentences summarising what happened and why it matters",
  "source": "Name of the news outlet (e.g. BBC, Reuters, CNN)",
  "url": "Direct URL to the article, or '#' if unavailable",
  "category": "One of: Politics | Technology | Business | Health | Science | Entertainment | Sports | World"
}

Return exactly 5 items. Prioritise stories with high global impact.`;

async function getTopNews(onProgress) {
  if (onProgress) onProgress('🔍 Scanning global news sources...');

  const messages = [
    {
      role: 'user',
      content: 'Search the web and find the top 5 most trending news stories right now. Return them as a JSON array.',
    },
  ];

  let response;

  // Tool-use loop: runs until Claude reaches end_turn
  // (web_search_20250305 is server-side — the API resolves searches automatically)
  while (true) {
    response = await anthropic.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      tools: [
        {
          type: 'web_search_20250305',
          name: 'web_search',
        },
      ],
      messages,
    });

    // If Claude finished, break out of the loop
    if (response.stop_reason === 'end_turn') break;

    // If Claude wants to use a tool, add its response and provide tool results
    if (response.stop_reason === 'tool_use') {
      if (onProgress) onProgress('🌐 Fetching live news from the web...');

      // Append Claude's assistant turn (contains tool_use blocks)
      messages.push({ role: 'assistant', content: response.content });

      // Build tool_result blocks for each tool_use request
      const toolResults = response.content
        .filter((block) => block.type === 'tool_use')
        .map((block) => ({
          type: 'tool_result',
          tool_use_id: block.id,
          content: 'Search executed. Please compile the results into the required JSON format.',
        }));

      messages.push({ role: 'user', content: toolResults });
    } else {
      // Unexpected stop reason — exit gracefully
      break;
    }
  }

  if (onProgress) onProgress('📋 Parsing news results...');

  // Extract all text content from the final response
  const fullText = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('');

  // Parse the JSON array from Claude's response
  const jsonMatch = fullText.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('Agent 1 could not extract a JSON array from the response.');
  }

  const newsItems = JSON.parse(jsonMatch[0]);

  if (!Array.isArray(newsItems) || newsItems.length === 0) {
    throw new Error('Agent 1 returned an empty or invalid news list.');
  }

  return newsItems;
}

module.exports = { getTopNews };
