# 🤖 Multi-Agent AI News Dashboard

A Node.js app that uses **two Claude AI agents** to fetch and analyse today's top news stories.

```
Agent 1 (claude-opus-4-5)   →   Agent 2 (claude-sonnet-4-5)
  Browses the web                Rates each story:
  Finds top 5 news        →      Positive / Negative / Neutral
  Returns structured JSON        Explains the rating
```

Results stream live to a beautiful dark editorial dashboard via **Server-Sent Events**.

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up your API key
```bash
cp .env.example .env
```

Open `.env` and paste your Anthropic API key:
```
ANTHROPIC_API_KEY=sk-ant-...
```

Get your key at: https://console.anthropic.com/

### 3. Start the server
```bash
npm start
```

Or with auto-reload during development:
```bash
npm run dev
```

### 4. Open the app
Navigate to **http://localhost:3000** and click **Run Agents**.

---

## 📁 Project Structure

```
multi-agent-news/
├── server.js               # Express server + SSE pipeline
├── agents/
│   ├── newsAgent.js        # Agent 1: web search → top 5 news
│   └── validatorAgent.js   # Agent 2: sentiment analysis
├── public/
│   └── index.html          # Frontend dashboard (HTML/CSS/JS)
├── .env.example            # Environment variable template
└── package.json
```

---

## 🏗️ How It Works

1. **User clicks "Run Agents"** → browser opens an SSE connection to `/api/run`
2. **Agent 1** calls the Anthropic API with the `web_search_20250305` tool enabled. Claude autonomously searches the web and returns the top 5 trending news stories as a JSON array.
3. The server immediately sends the raw news cards to the frontend (they appear in "pending" state with a loading indicator).
4. **Agent 2** analyses each story one by one, calling the Anthropic API to classify its sentiment as **Positive**, **Negative**, or **Neutral** with a confidence score and a reason.
5. As each story is rated, the result streams to the frontend and the card updates live.

---

## ⚙️ Configuration

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key (required) |
| `PORT` | Server port (default: 3000) |

### Changing Models

Edit the model strings in `agents/newsAgent.js` and `agents/validatorAgent.js`:

```js
// newsAgent.js — uses a more powerful model for web browsing
model: 'claude-opus-4-5'

// validatorAgent.js — uses a faster model for classification
model: 'claude-sonnet-4-5'
```

---

## 💡 How to Extend This

- **Add more agents** — e.g. a translation agent, a summarisation agent, or a fact-checker
- **Persist results** — save rated news to a SQLite/PostgreSQL database
- **Add filters** — let users filter by category or sentiment
- **Schedule runs** — use `node-cron` to refresh news automatically every hour
- **Add email delivery** — send the brief to a mailing list using SendGrid
