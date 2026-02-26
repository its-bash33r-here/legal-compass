'use client';
import { useState, useRef } from 'react';

interface AnalysisResult {
  title: string;
  snippet: string;
  risk: 'Strict' | 'Moderate' | 'Standard';
  recommendation: string;
}

interface AssistantMessage {
  role: 'assistant';
  mode: 'agent' | 'search';
  results: AnalysisResult[];
  agentText?: string;
  error?: string;
}

interface UserMessage {
  role: 'user';
  content: string;
}

type Message = UserMessage | AssistantMessage;

const RISK_CONFIG = {
  Strict: {
    badge: 'bg-red-100 text-red-700 border-red-200',
    border: 'border-l-red-500',
    icon: '🔴',
    rec: 'bg-red-50 text-red-700',
    recIcon: '⚠️',
  },
  Moderate: {
    badge: 'bg-amber-100 text-amber-700 border-amber-200',
    border: 'border-l-amber-400',
    icon: '🟡',
    rec: 'bg-amber-50 text-amber-700',
    recIcon: '💡',
  },
  Standard: {
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    border: 'border-l-emerald-400',
    icon: '🟢',
    rec: 'bg-emerald-50 text-emerald-700',
    recIcon: '✅',
  },
};

function ResultCard({ result, index }: { result: AnalysisResult; index: number }) {
  const cfg = RISK_CONFIG[result.risk];
  return (
    <div className={`bg-white rounded-xl border border-slate-200 border-l-4 ${cfg.border} shadow-sm overflow-hidden`}>
      <div className="p-4 space-y-3">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-slate-400 text-xs font-mono shrink-0">#{index + 1}</span>
            <span className="text-sm font-semibold text-slate-800 truncate">{result.title}</span>
          </div>
          <span className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-full border ${cfg.badge}`}>
            {cfg.icon} {result.risk}
          </span>
        </div>

        {/* Snippet */}
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Relevant Clause</p>
          <p className="text-sm text-slate-600 leading-relaxed italic">&ldquo;{result.snippet}&rdquo;</p>
        </div>

        {/* Recommendation */}
        <div className={`rounded-lg px-3 py-2 text-sm ${cfg.rec}`}>
          {cfg.recIcon} <span className="font-medium">Recommendation:</span> {result.recommendation}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setQuery('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();

      if (data.error) {
        setMessages((prev) => [...prev, { role: 'assistant', mode: 'search', results: [], error: data.error }]);
      } else if (data.mode === 'agent') {
        setMessages((prev) => [...prev, { role: 'assistant', mode: 'agent', results: [], agentText: data.agentText }]);
      } else if (data.results) {
        setMessages((prev) => [...prev, { role: 'assistant', mode: 'search', results: data.results }]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', mode: 'search', results: [], error: 'Unexpected response format.' }]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', mode: 'search', results: [], error: 'Network error. Please try again.' }]);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSearch();
    }
  };

  const examples = [
    'What is the confidentiality duration in the NDA?',
    'Find indemnification clauses and rate their risk',
    'Does the contract have an automatic renewal clause?',
    'Summarize the termination provisions',
  ];

  return (
    <main className="flex min-h-screen flex-col items-center bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="w-full border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">⚖️</span>
            <div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">Legal Risk Compass</h1>
              <p className="text-xs text-slate-500">AI-Powered Contract Analysis · Elastic Agent Builder</p>
            </div>
          </div>
          <span className="text-xs bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full font-medium border border-emerald-200">
            v1.0
          </span>
        </div>
      </header>

      {/* Chat / Results Area */}
      <div className="flex-1 w-full max-w-3xl px-6 py-8 space-y-8">
        {/* Empty state */}
        {messages.length === 0 && !loading && (
          <div className="text-center py-16 space-y-6">
            <div className="text-6xl">📜</div>
            <h2 className="text-2xl font-semibold text-slate-700">Analyze Any Contract Clause</h2>
            <p className="text-slate-500 max-w-md mx-auto text-sm">
              Ask a question about your legal documents. The AI will search, retrieve,
              reason about risk, and advise.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto pt-4">
              {examples.map((ex) => (
                <button
                  key={ex}
                  onClick={() => { setQuery(ex); textareaRef.current?.focus(); }}
                  className="text-left text-sm p-3 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-slate-600 transition-colors shadow-sm"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message thread */}
        {messages.map((msg, i) => (
          <div key={i} className="space-y-4">
            {msg.role === 'user' ? (
              <div className="flex justify-end">
                <div className="max-w-[80%] bg-blue-600 text-white rounded-2xl rounded-br-md px-5 py-3 text-sm shadow-sm">
                  {msg.content}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Pipeline label */}
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span>⚖️</span>
                  <span className="text-slate-400">Search → Retrieve → Reason → Advise</span>
                  {msg.mode === 'agent' ? (
                    <span className="ml-auto px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-bold tracking-wide">⚡ AGENT BUILDER</span>
                  ) : (
                    <span className="ml-auto px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 text-[10px] font-bold tracking-wide">ES SEARCH</span>
                  )}
                </div>

                {msg.error ? (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
                    ⚠️ {msg.error}
                  </div>
                ) : msg.mode === 'agent' && msg.agentText ? (
                  <div className="bg-white rounded-xl border border-blue-200 border-l-4 border-l-blue-500 shadow-sm p-5">
                    <div className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-3">AI Agent Analysis</div>
                    <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{msg.agentText}</div>
                  </div>
                ) : msg.results.length === 0 ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-500">
                    No relevant clauses found in the document corpus.
                  </div>
                ) : (
                  msg.results.map((r, j) => <ResultCard key={j} result={r} index={j} />)
                )}
              </div>
            )}
          </div>
        ))}

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
              <span>⚖️</span>
              <span>Search → Retrieve → Reason → Advise</span>
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-slate-200 border-l-4 border-l-slate-200 shadow-sm p-4 space-y-3 animate-pulse">
                <div className="flex justify-between">
                  <div className="h-4 bg-slate-100 rounded w-1/3" />
                  <div className="h-6 bg-slate-100 rounded-full w-20" />
                </div>
                <div className="h-16 bg-slate-100 rounded-lg" />
                <div className="h-8 bg-slate-100 rounded-lg" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <div className="w-full border-t border-slate-200 bg-white/80 backdrop-blur-sm sticky bottom-0">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <div className="flex gap-3 items-end">
            <textarea
              ref={textareaRef}
              className="flex-1 p-4 border border-slate-300 rounded-xl shadow-sm text-slate-900 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400"
              rows={2}
              placeholder="Paste a clause or ask a question... (Enter to send)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              onClick={handleSearch}
              disabled={loading || !query.trim()}
              className="h-12 px-6 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors shrink-0 shadow-sm"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Working
                </span>
              ) : 'Analyze'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
