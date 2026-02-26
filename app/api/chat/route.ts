import { NextResponse } from 'next/server';
import { Client } from '@elastic/elasticsearch';

// ── Elasticsearch client (for fallback search) ──────────────────────────────
const esClient = new Client({
  node: process.env.ELASTIC_ENDPOINT!,
  auth: { apiKey: process.env.ELASTIC_API_KEY! },
  serverMode: 'serverless',
});

const INDEX = 'search-obog';

// ── Risk rating (used by fallback path) ─────────────────────────────────────
const HIGH_RISK = ['indemnif', 'unlimited liability', 'perpetual', 'irrevocable', 'waive', 'penalty', 'liquidated damages'];
const MEDIUM_RISK = ['automatic renewal', 'evergreen', 'non-compete', 'exclusiv', 'confidential', 'termination'];

function rateRisk(text: string): 'Strict' | 'Moderate' | 'Standard' {
  const lower = text.toLowerCase();
  if (HIGH_RISK.some((k) => lower.includes(k))) return 'Strict';
  if (MEDIUM_RISK.some((k) => lower.includes(k))) return 'Moderate';
  return 'Standard';
}

function recommendationFor(risk: 'Strict' | 'Moderate' | 'Standard'): string {
  if (risk === 'Strict') return 'High legal exposure detected. Consult counsel before signing.';
  if (risk === 'Moderate') return 'Review carefully. Consider negotiating more balanced terms.';
  return 'Standard terms. Acceptable under typical commercial agreements.';
}

export interface AnalysisResult {
  title: string;
  snippet: string;
  risk: 'Strict' | 'Moderate' | 'Standard';
  recommendation: string;
}

// ── Try Kibana Agent Builder API ─────────────────────────────────────────────
async function callKibanaAgent(message: string): Promise<string | null> {
  const kibanaUrl = process.env.ELASTIC_AGENT_URL;
  const agentId = process.env.ELASTIC_AGENT_ID;
  const apiKey = process.env.ELASTIC_API_KEY;

  if (!kibanaUrl || !agentId || !apiKey || agentId === 'your_agent_id_here') {
    return null;
  }

  // Try known Elastic Agent Builder endpoint patterns
  const endpoints = [
    `${kibanaUrl}/internal/agent_builder/agents/${agentId}/chat`,
    `${kibanaUrl}/api/agent_builder/agents/${agentId}/chat`,
    `${kibanaUrl}/internal/elastic_assistant/chat/complete`,
    `${kibanaUrl}/api/elastic_assistant/agents/${agentId}/chat`,
    `${kibanaUrl}/internal/agents/${agentId}/chat`,
  ];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'kbn-xsrf': 'true',
    Authorization: `ApiKey ${apiKey}`,
  };

  const body = JSON.stringify({
    messages: [{ role: 'user', content: message }],
    agentId,
  });

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, { method: 'POST', headers, body });
      if (res.status === 404) {
        console.log(`404 → ${endpoint}`);
        continue;
      }
      if (!res.ok) {
        const err = await res.text();
        console.warn(`${res.status} at ${endpoint}: ${err.slice(0, 200)}`);
        continue;
      }
      console.log(`✓ Agent responded from: ${endpoint}`);
      const data = await res.json();
      return (
        data.message?.content ||
        data.choices?.[0]?.message?.content ||
        data.response ||
        data.result ||
        data.output ||
        data.text ||
        null
      );
    } catch (err) {
      console.warn(`Error at ${endpoint}:`, err);
    }
  }

  console.warn('All Agent Builder endpoints failed — using ES search fallback');
  return null;
}

// ── Fallback: direct ES search + keyword risk rating ────────────────────────
async function searchAndRate(message: string): Promise<AnalysisResult[]> {
  const result = await esClient.search({
    index: INDEX,
    query: {
      multi_match: {
        query: message,
        fields: [
          'attachment.content^3',
          'attachment.title^2',
          'title^2',
          'content',
          'attachment.author',
        ],
        type: 'best_fields',
        fuzziness: 'AUTO',
      },
    },
    size: 3,
  });

  return result.hits.hits.map((hit, i) => {
    const src = (hit._source ?? {}) as Record<string, unknown>;
    const att = (src['attachment'] ?? {}) as Record<string, unknown>;

    const title =
      (src.title as string) ||
      (att.title as string) ||
      (src.filename as string) ||
      `Document ${i + 1}`;

    const content =
      (att.content as string) ||
      (src.content as string) ||
      (src.body as string) ||
      JSON.stringify(src).slice(0, 400);

    const snippet = content.slice(0, 500).replace(/\s+/g, ' ').trim();
    const risk = rateRisk(snippet);

    return {
      title,
      snippet: snippet + (content.length > 500 ? '...' : ''),
      risk,
      recommendation: recommendationFor(risk),
    };
  });
}

// ── Route handler ────────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // 1. Try the real Kibana Agent Builder first
    const agentResponse = await callKibanaAgent(message);
    if (agentResponse) {
      return NextResponse.json({
        mode: 'agent',  // tells the UI this came from the real agent
        agentText: agentResponse,
        results: [],
      });
    }

    // 2. Fallback: direct ES search + keyword risk rating
    const results = await searchAndRate(message);
    return NextResponse.json({
      mode: 'search',  // tells UI this is the fallback path
      results,
      total: results.length,
    });
  } catch (error) {
    console.error('Route error:', error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: `Failed: ${msg}` }, { status: 500 });
  }
}
