import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import Layout from '../components/Layout';
import { ArrowLeft, Sparkles, ChevronDown, Send, Pencil, Check, X, Flame, Thermometer, Snowflake, Zap } from 'lucide-react';

const STATUSES = ['New', 'Replied', 'Follow-up Due', 'Booked', 'Lost'];
const STATUS_COLORS = {
  'New':           'bg-blue-100 text-blue-700',
  'Replied':       'bg-green-100 text-green-700',
  'Follow-up Due': 'bg-amber-100 text-amber-700',
  'Booked':        'bg-purple-100 text-purple-700',
  'Lost':          'bg-gray-100 text-gray-500',
};
const TEMP_CONFIG = {
  'Hot':  { color: 'text-red-600',   bg: 'bg-red-50',   icon: Flame },
  'Warm': { color: 'text-amber-600', bg: 'bg-amber-50', icon: Thermometer },
  'Cold': { color: 'text-blue-500',  bg: 'bg-blue-50',  icon: Snowflake },
};

export default function ConversationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const bottomRef = useRef(null);
  const [data, setData] = useState(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('New');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const loadConversation = () =>
    api.get(`/api/dms/${id}`).then(r => {
      setData(r.data);
      setStatus(r.data.conversation.lead_status || 'New');
    });

  useEffect(() => { loadConversation(); }, [id]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [data?.messages]);

  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    try {
      const r = await api.post(`/api/dms/${id}/reply`, { message: reply });
      setReply('');
      setSuggestions([]);
      await loadConversation();
      if (r.data?.meta?.delivery_warning) {
        alert(`Message saved but Instagram delivery failed:\n${r.data.meta.delivery_warning}`);
      }
    } finally {
      setSending(false);
    }
  };

  const updateStatus = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await api.patch(`/api/dms/${id}/status`, { status: newStatus });
      setStatus(newStatus);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const saveName = async () => {
    if (!nameInput.trim()) return;
    await api.patch(`/api/dms/${id}/name`, { name: nameInput.trim() });
    setData(d => ({ ...d, conversation: { ...d.conversation, participant_name: nameInput.trim() } }));
    setEditingName(false);
  };

  const getSuggestions = async () => {
    setLoadingSuggestions(true);
    setSuggestions([]);
    try {
      const r = await api.post(`/api/ai/suggest/${id}`);
      setSuggestions(r.data.suggestions || []);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to get suggestions');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const analyzeConversation = async () => {
    setAnalyzing(true);
    try {
      const r = await api.post(`/api/ai/analyze/${id}`);
      setAnalysis(r.data);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to analyze');
    } finally {
      setAnalyzing(false);
    }
  };

  if (!data) return (
    <Layout>
      <div className="flex items-center justify-center h-full text-gray-400 text-sm">Loading...</div>
    </Layout>
  );

  const { conversation, messages } = data;
  const TempIcon = analysis ? (TEMP_CONFIG[analysis.temperature]?.icon || Thermometer) : null;

  return (
    <Layout>
      <div className="flex flex-col h-screen">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-5 py-3.5 flex items-center gap-4 shadow-sm">
          <button
            onClick={() => navigate('/conversations')}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-md hover:bg-gray-100"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="flex-1 min-w-0">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false); }}
                  className="text-sm border border-purple-300 rounded-md px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-purple-400 w-48"
                />
                <button onClick={saveName} className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors">
                  <Check size={14} />
                </button>
                <button onClick={() => setEditingName(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded transition-colors">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 text-xs font-bold shrink-0">
                  {(conversation.participant_name || '?')[0].toUpperCase()}
                </div>
                <p className="font-semibold text-gray-900 text-sm">{conversation.participant_name || 'Unknown'}</p>
                <button
                  onClick={() => { setNameInput(conversation.participant_name || ''); setEditingName(true); }}
                  className="p-1 text-gray-300 hover:text-purple-500 hover:bg-purple-50 rounded transition-colors"
                >
                  <Pencil size={12} />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={analyzeConversation}
              disabled={analyzing}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-purple-200 text-purple-600 rounded-full hover:bg-purple-50 disabled:opacity-50 transition-colors font-medium"
            >
              <Zap size={12} />
              {analyzing ? 'Analyzing...' : 'Analyze'}
            </button>
            <div className="relative">
              <select
                value={status}
                onChange={e => updateStatus(e.target.value)}
                disabled={updatingStatus}
                className={`appearance-none text-xs font-medium pl-3 pr-7 py-1.5 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-400 ${STATUS_COLORS[status]}`}
              >
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
            </div>
          </div>
        </div>

        {/* AI Analysis Panel */}
        {analysis && (
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-purple-100 px-5 py-4">
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1.5">
                  <Sparkles size={14} className="text-purple-600" />
                  <span className="text-xs font-bold text-purple-700 uppercase tracking-wide">AI Analysis</span>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">{analysis.summary}</p>
                {analysis.next_action && (
                  <p className="text-xs text-purple-600 mt-2 font-medium">→ {analysis.next_action}</p>
                )}
              </div>
              {analysis.temperature && TempIcon && (
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full shrink-0 ${TEMP_CONFIG[analysis.temperature]?.bg}`}>
                  <TempIcon size={13} className={TEMP_CONFIG[analysis.temperature]?.color} />
                  <span className={`text-xs font-bold ${TEMP_CONFIG[analysis.temperature]?.color}`}>
                    {analysis.temperature}
                  </span>
                </div>
              )}
              <button onClick={() => setAnalysis(null)} className="text-gray-300 hover:text-gray-500 transition-colors shrink-0">
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-3 bg-gray-50">
          {messages.length === 0 ? (
            <p className="text-center text-sm text-gray-300 mt-12">No messages yet.</p>
          ) : (
            messages.map(m => (
              <div key={m.id} className={`flex ${m.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xs lg:max-w-sm xl:max-w-md px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  m.direction === 'outbound'
                    ? 'bg-purple-600 text-white rounded-br-sm shadow-sm'
                    : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm shadow-sm'
                }`}>
                  <p>{m.body}</p>
                  <p className={`text-xs mt-1.5 ${m.direction === 'outbound' ? 'text-purple-200' : 'text-gray-300'}`}>
                    {m.sent_at ? new Date(m.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* AI Suggestions */}
        {suggestions.length > 0 && (
          <div className="bg-white border-t border-gray-100 px-5 py-4">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={13} className="text-purple-500" />
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">AI Suggested Replies</p>
              <span className="text-xs text-gray-300">· click to use</span>
            </div>
            <div className="space-y-2">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => { setReply(s); setSuggestions([]); }}
                  className="w-full text-left text-sm px-4 py-3 bg-purple-50 hover:bg-purple-100 text-gray-700 rounded-xl border border-purple-100 hover:border-purple-200 transition-all leading-relaxed"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Reply box */}
        <form onSubmit={sendReply} className="bg-white border-t border-gray-100 px-4 py-3 flex gap-2 items-center">
          <button
            type="button"
            onClick={getSuggestions}
            disabled={loadingSuggestions}
            className="shrink-0 flex items-center gap-1.5 text-xs px-3 py-2.5 border border-purple-200 text-purple-600 rounded-full hover:bg-purple-50 disabled:opacity-50 transition-colors whitespace-nowrap font-medium"
          >
            <Sparkles size={12} className={loadingSuggestions ? 'animate-pulse' : ''} />
            {loadingSuggestions ? 'Thinking...' : 'AI Suggest'}
          </button>
          <input
            type="text"
            value={reply}
            onChange={e => setReply(e.target.value)}
            placeholder="Type a reply..."
            className="flex-1 px-4 py-2.5 border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-50 focus:bg-white transition-colors"
          />
          <button
            type="submit"
            disabled={sending || !reply.trim()}
            className="shrink-0 w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center hover:bg-purple-700 disabled:opacity-40 transition-colors"
          >
            <Send size={15} className={sending ? 'opacity-50' : ''} />
          </button>
        </form>
      </div>
    </Layout>
  );
}
