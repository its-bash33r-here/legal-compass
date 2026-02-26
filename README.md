# ⚖️ Legal Risk Compass

**AI-Powered Contract Risk Analysis** — Built with [Elastic Agent Builder](https://www.elastic.co/) and [Next.js](https://nextjs.org/)

> Submitted for the **Elastic Hackathon 2026**

---

## 🎯 What It Does

Legal Risk Compass is an AI-powered legal assistant that helps lawyers, compliance teams, and business professionals analyze contract clauses for hidden risks. It uses a **Search → Retrieve → Reason → Advise** pipeline powered by Elastic's Agent Builder to:

- **Search** across a corpus of ingested legal documents (NDAs, service agreements, etc.)
- **Retrieve** relevant clauses and full documents using Elastic's vector/hybrid search
- **Reason** about risk levels (Strict, Moderate, Standard) using LLM-powered analysis
- **Advise** with actionable recommendations and suggested clause modifications

## 🏗️ Architecture

```
┌───────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│   Next.js UI  │────▶│  Next.js API Route│────▶│  Elastic Agent      │
│  (React Chat) │◀────│  /api/chat        │◀────│  Builder            │
└───────────────┘     └──────────────────┘     │                     │
                                                │  ┌───────────────┐ │
                                                │  │ Elasticsearch  │ │
                                                │  │ (Vector Search)│ │
                                                │  └───────────────┘ │
                                                │  ┌───────────────┐ │
                                                │  │ LLM (Reasoning│ │
                                                │  │  & Analysis)  │ │
                                                │  └───────────────┘ │
                                                └─────────────────────┘
```

1. **Frontend** — A chat-style React interface where users paste clauses or ask questions
2. **API Route** — A Next.js server route that securely proxies requests to the Elastic Agent
3. **Elastic Agent** — Orchestrates search, document retrieval, and LLM-powered risk analysis

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- An [Elastic Cloud](https://cloud.elastic.co/) deployment with Agent Builder configured
- Legal documents indexed in Elasticsearch

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/legal-compass.git
cd legal-compass
npm install
```

### Configuration

Create a `.env.local` file in the project root:

```env
ELASTIC_ENDPOINT="https://your-deployment.es.us-central1.gcp.cloud.es.io"
ELASTIC_API_KEY="your_api_key_here"
ELASTIC_AGENT_ID="your_agent_id_here"
ELASTIC_AGENT_URL="https://your-deployment.kb.us-central1.gcp.cloud.es.io"
```

**Where to find these values:**

| Variable | Location |
|---|---|
| `ELASTIC_ENDPOINT` | Elastic Cloud → Deployment → Elasticsearch endpoint |
| `ELASTIC_API_KEY` | Kibana → Management → Security → API Keys |
| `ELASTIC_AGENT_ID` | Kibana → Agent Builder → Your Agent → Settings / URL |
| `ELASTIC_AGENT_URL` | Kibana → Agent Builder → API Reference |

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📸 Screenshots

| Landing Page | Analysis Result |
|---|---|
| ![Landing](docs/landing.png) | ![Analysis](docs/analysis.png) |

## 🧠 How the Agent Works

The Elastic Agent is configured with:

1. **Elasticsearch Tool** — Performs hybrid (BM25 + vector) search across the legal document index
2. **Document Retrieval Tool** — Fetches full document content by ID for deep analysis
3. **System Prompt** — Instructs the LLM to act as a legal risk analyst, rating clauses as:
   - 🟢 **Standard** — Common, balanced terms
   - 🟡 **Moderate** — Some risk, worth reviewing
   - 🔴 **Strict** — High risk, recommend legal counsel

## 🛠️ Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4
- **Backend:** Next.js API Routes (Edge-compatible)
- **AI/Search:** Elastic Agent Builder, Elasticsearch (vector search), LLM integration
- **Language:** TypeScript

## 📁 Project Structure

```
legal-compass/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts     # Proxies requests to Elastic Agent
│   ├── globals.css           # Tailwind styles
│   ├── layout.tsx            # Root layout with metadata
│   └── page.tsx              # Main chat UI
├── public/                   # Static assets
├── .env.local                # Credentials (not committed)
├── package.json
├── tsconfig.json
└── README.md
```

## 🔒 Security

- API keys are stored in `.env.local` (never committed to git)
- All agent communication goes through the server-side API route
- No credentials are exposed to the browser

## 📝 License

MIT

---

**Built with ❤️ for the Elastic Hackathon 2026**
