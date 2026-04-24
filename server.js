/**
 * Multi-Agent News App — Express Server
 *
 * Orchestrates two AI agents:
 *  - Agent 1 (newsAgent): Browses the web and finds top 5 trending stories
 *  - Agent 2 (validatorAgent): Analyses each story for sentiment
 *
 * Uses Server-Sent Events (SSE) to stream real-time updates to the frontend.
 */

require('dotenv').config();

const express = require('express');
const path = require('path');
const { getTopNews } = require('./agents/newsAgent');
const { validateNews } = require('./agents/validatorAgent');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Static files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── SSE Agent Pipeline ────────────────────────────────────────────────────────
app.get('/api/run', async (req, res) => {
  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable Nginx buffering if present

  /**
   * Helper to send a typed SSE event to the client.
   * Format: "event: <type>\ndata: <json>\n\n"
   */
  const send = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    // ── AGENT 1: News Browser ──────────────────────────────────────────────────
    send('agent_status', {
      agent: 1,
      status: 'working',
      message: 'Browsing the web for top trending news...',
    });

    const newsItems = await getTopNews((progressMessage) => {
      send('agent_status', { agent: 1, status: 'working', message: progressMessage });
    });

    send('agent_status', {
      agent: 1,
      status: 'done',
      message: `Found ${newsItems.length} trending stories ✓`,
    });

    // Send all raw news items to the frontend immediately
    send('news_found', { items: newsItems });

    // ── AGENT 2: Validator ─────────────────────────────────────────────────────
    send('agent_status', {
      agent: 2,
      status: 'working',
      message: 'Analysing sentiment of each story...',
    });

    await validateNews(newsItems, (ratedItem, index) => {
      // Stream each rated item as it's processed
      send('news_rated', { item: ratedItem, index });

      send('agent_status', {
        agent: 2,
        status: 'working',
        message: `Rated story ${index + 1} of ${newsItems.length}: ${ratedItem.rating}`,
      });
    });

    send('agent_status', {
      agent: 2,
      status: 'done',
      message: `All ${newsItems.length} stories rated ✓`,
    });

    send('complete', { total: newsItems.length });
  } catch (err) {
    console.error('Agent pipeline error:', err);
    send('error', { message: err.message });
  } finally {
    res.end();
  }
});

// ─── Start server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════════╗`);
  console.log(`║   🤖 Multi-Agent News App is running      ║`);
  console.log(`║   http://localhost:${PORT}                  ║`);
  console.log(`╚══════════════════════════════════════════╝\n`);
  console.log(`  Agent 1 → claude-opus-4-5  (web search)`);
  console.log(`  Agent 2 → claude-sonnet-4-5  (sentiment)\n`);
});
