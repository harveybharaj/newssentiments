/**
 * Agent 2: News Validator
 * Analyses each news story from Agent 1 and rates it as Positive, Negative, or Neutral.
 * Also provides a confidence score and a one-sentence reasoning.
 */

const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are a professional news sentiment analysis agent. Your job is to analyse news stories and classify their overall sentiment impact on society.

Rating guidelines:
- "Positive" — stories about progress, achievements, solutions, good outcomes, hope
- "Negative" — stories about conflict, disasters, crime, failures, harm, danger  
- "Neutral" — factual updates, announcements, mixed outcomes, or ambiguous impact

Return ONLY a valid JSON object — no markdown, no backticks, no explanation. Just raw JSON with exactly these fields:
{
  "rating": "Positive" | "Negative" | "Neutral",
  "reason": "One sentence explaining the rating based on societal impact",
  "confidence": 0-100
}`;

/**
 * Rate a single news item.
 * @param {Object} item - A news item from Agent 1
 * @returns {Object} The item enriched with rating, reason, and confidence
 */
async function rateNewsItem(item) {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 256,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Analyse the sentiment of this news story:

Title: ${item.title}
Summary: ${item.summary}
Source: ${item.source}
Category: ${item.category}

Return your analysis as JSON only.`,
      },
    ],
  });

  const text = response.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const analysis = jsonMatch
      ? JSON.parse(jsonMatch[0])
      : { rating: 'Neutral', reason: 'Could not analyse this story.', confidence: 50 };

    return { ...item, ...analysis };
  } catch {
    return { ...item, rating: 'Neutral', reason: 'Analysis parsing failed.', confidence: 50 };
  }
}

/**
 * Validate and rate all news items sequentially.
 * Calls onItemRated after each item so the UI can update in real-time.
 * @param {Array} newsItems - Array of news items from Agent 1
 * @param {Function} onItemRated - Callback called with (ratedItem, index) after each rating
 */
async function validateNews(newsItems, onItemRated) {
  const ratedItems = [];

  for (let i = 0; i < newsItems.length; i++) {
    const ratedItem = await rateNewsItem(newsItems[i]);
    ratedItems.push(ratedItem);
    if (onItemRated) onItemRated(ratedItem, i);
  }

  return ratedItems;
}

module.exports = { validateNews };
