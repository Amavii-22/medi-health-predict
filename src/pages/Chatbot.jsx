import { useState, useEffect, useRef } from 'react';
import Card from '../components/Card';
import api from '../lib/api';

const QUICK_PROMPTS = [
  { label: '🥗 Meal plan', question: 'Can you suggest a meal plan based on my health risks?' },
  { label: '📉 Lower glucose', question: 'How can I lower my blood glucose level naturally?' },
  { label: '🧪 Tests', question: 'What medical tests should I consider based on my risk profile?' },
];

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'bot',
  text: "Hello! 👋 I'm VitaBot, powered by GPT-4o. Ask me about your health risks, diet, exercise, or any general health question.",
};

export default function Chatbot() {
  // ─── State ───
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(true);

  // ─── Refs ───
  const messagesEndRef = useRef(null);
  const tempIdCounter = useRef(0);

  // ─── Helper functions ───

  const loadSession = async (sessionId) => {
    setCurrentSessionId(sessionId);
    try {
      const { data } = await api.get(`/chat/history?session_id=${sessionId}`);

      if (data.messages && data.messages.length > 0) {
        setMessages(
          data.messages.map((msg) => ({
            id: msg.id,
            role: msg.role === 'assistant' ? 'bot' : 'user',
            text: msg.content,
          }))
        );
      } else {
        setMessages([WELCOME_MESSAGE]);
      }
    } catch (err) {
      console.error('Failed to load session:', err);
      setMessages([WELCOME_MESSAGE]);
    }
  };

  const loadSessions = async (autoLoadFirst = false) => {
    try {
      const { data } = await api.get('/chat/sessions');
      const sessionsList = data.sessions || [];
      setSessions(sessionsList);

      if (autoLoadFirst && sessionsList.length > 0) {
        await loadSession(sessionsList[0].session_id);
      }
    } catch (err) {
      console.error('Failed to load sessions:', err);
    } finally {
      setSessionsLoading(false);
    }
  };

  const startNewChat = () => {
    setCurrentSessionId(null);
    setMessages([WELCOME_MESSAGE]);
    setInput('');
  };

  const deleteSession = async (sessionId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;

    try {
      await api.delete(`/chat/sessions/${sessionId}`);

      if (sessionId === currentSessionId) {
        startNewChat();
      }
      loadSessions();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const getTempId = () => {
    tempIdCounter.current += 1;
    return `temp-${tempIdCounter.current}`;
  };

  const send = async (text = input) => {
    const message = text.trim();
    if (!message || loading) return;

    setInput('');

    setMessages((m) => [
      ...m.filter((msg) => msg.id !== 'welcome'),
      { id: getTempId(), role: 'user', text: message },
    ]);

    setLoading(true);

    try {
      const { data } = await api.post('/chat', {
        message,
        session_id: currentSessionId,
      });

      setCurrentSessionId(data.session_id);

      setMessages((m) => [
        ...m,
        { id: data.message_id, role: 'bot', text: data.response },
      ]);

      loadSessions();
    } catch (err) {
      console.error('Chat error:', err);
      const errMsg =
        err.response?.data?.error ||
        'Sorry, I had trouble responding. Please try again.';
      setMessages((m) => [
        ...m,
        { id: getTempId(), role: 'bot', text: `⚠️ ${errMsg}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const formatDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return d.toLocaleDateString();
  };

  // ─── Effects ───

  // Auto-scroll to newest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Load sessions list on mount, auto-open most recent
  useEffect(() => {
    (async () => {
      await loadSessions(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Render ───
  return (
    <>
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold">VitaBot AI Assistant</h1>
        <p className="text-sm text-sub mt-1">Ask anything about your health</p>
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4"
        style={{ height: 'calc(100vh - 180px)' }}
      >
        {/* SIDEBAR — CHAT HISTORY */}
        <Card className="!p-0 overflow-hidden flex flex-col">
          <div className="p-3 border-b border-mint-dim">
            <button
              onClick={startNewChat}
              className="w-full bg-mint text-ink font-bold py-2 rounded-lg hover:bg-mint/90 transition flex items-center justify-center gap-2"
            >
              <span className="text-lg">+</span> New Chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            <div className="text-[10px] uppercase tracking-widest text-muted px-2 py-2">
              History
            </div>

            {sessionsLoading ? (
              <div className="text-xs text-sub p-3 text-center">Loading...</div>
            ) : sessions.length === 0 ? (
              <div className="text-xs text-sub p-3 text-center">
                No conversations yet.
                <br />
                Start chatting!
              </div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.session_id}
                  onClick={() => loadSession(s.session_id)}
                  className={`group relative px-3 py-2.5 rounded-lg mb-1 cursor-pointer transition ${
                    s.session_id === currentSessionId
                      ? 'bg-mint-dim border border-mint'
                      : 'hover:bg-mint-dim/40 border border-transparent'
                  }`}
                >
                  <div className="text-xs font-medium text-white truncate pr-6">
                    {s.title}
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <div className="text-[10px] text-muted">
                      {formatDate(s.updated_at)}
                    </div>
                    <div className="text-[10px] text-muted">
                      {s.message_count} msg
                    </div>
                  </div>
                  <button
                    onClick={(e) => deleteSession(s.session_id, e)}
                    className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition text-rose hover:text-rose/80 text-xs"
                    title="Delete conversation"
                  >
                    🗑️
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* MAIN CHAT AREA */}
        <Card className="flex flex-col !p-0 overflow-hidden">
          {/* HEADER */}
          <div className="p-3 px-5 border-b border-mint-dim flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-mint to-sky flex items-center justify-center">
              🤖
            </div>
            <div>
              <div className="font-display font-bold text-sm">VitaBot AI</div>
              <div className="text-xs text-sage flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-sage animate-pulse" />
                Online · Powered by GPT-4o
              </div>
            </div>
          </div>

          {/* MESSAGES */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold self-end shrink-0 ${
                    m.role === 'bot'
                      ? 'bg-gradient-to-br from-mint to-sky text-ink'
                      : 'bg-gradient-to-br from-violet to-sky text-white'
                  }`}
                >
                  {m.role === 'bot' ? '🤖' : 'You'}
                </div>
                <div
                  className={`max-w-[72%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'bot'
                      ? 'bg-ink-3 border border-mint-dim rounded-bl-sm'
                      : 'bg-mint-dim border border-mint rounded-br-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-mint to-sky text-ink flex items-center justify-center text-xs self-end shrink-0">
                  🤖
                </div>
                <div className="bg-ink-3 border border-mint-dim rounded-2xl rounded-bl-sm px-4 py-3">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-mint animate-bounce" style={{ animationDelay: '0s' }} />
                    <span className="w-2 h-2 rounded-full bg-mint animate-bounce" style={{ animationDelay: '0.15s' }} />
                    <span className="w-2 h-2 rounded-full bg-mint animate-bounce" style={{ animationDelay: '0.3s' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* INPUT */}
          <div className="p-4 border-t border-mint-dim bg-ink-3">
            <div className="flex gap-1.5 mb-2 flex-wrap">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => send(p.question)}
                  disabled={loading}
                  className="bg-mint-dim border border-mint text-mint px-3 py-1 rounded-full text-xs hover:bg-mint/20 disabled:opacity-50 transition"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                placeholder={loading ? 'VitaBot is thinking...' : 'Ask VitaBot anything...'}
                className="flex-1 px-3 py-2 bg-ink-2 border border-mint-dim rounded-xl text-sm outline-none focus:border-mint disabled:opacity-50"
              />
              <button
                onClick={() => send()}
                disabled={loading || !input.trim()}
                className="w-10 h-10 rounded-lg bg-mint text-ink text-lg hover:bg-mint/90 disabled:opacity-50 transition"
              >
                ➤
              </button>
            </div>
            <p className="text-[10px] text-muted mt-2 text-center">
              ⚠️ VitaBot offers general guidance. Always consult a doctor for medical advice.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}