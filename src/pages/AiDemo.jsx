import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Layout from '../components/Layout';
import { Sparkles, RotateCcw, Brain, User, Bot, BookOpen } from 'lucide-react';

const PRESET_QUESTIONS = [
  'Hi! How much does a wedding shoot cost?',
  'Do you have availability in December?',
  'What all is included in the package?',
  'Can I get a discount?',
  'How many photos will I get?',
  'Do you travel to other cities?',
];

export default function AiDemo() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hey there! 👋 How can I help you today?', sender: 'ai' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('customer');
  const [hasProfile, setHasProfile] = useState(null);
  const [saved, setSaved] = useState({});
  const bottomRef = useRef(null);

  useEffect(() => {
    api.get('/api/ai/profile').then(r => setHasProfile(!!r.data?.business_name));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const content = text || input.trim();
    if (!content || loading) return;
    setInput('');

    if (mode === 'customer') {
      const userMsg = { role: 'user', content, sender: 'customer' };
      const newHistory = [...messages, userMsg];
      setMessages(newHistory);
      setLoading(true);
      try {
        const history = newHistory.map(m => ({ role: m.role, content: m.content }));
        const r = await api.post('/api/ai/chat', { history });
        setMessages(prev => [...prev, { role: 'assistant', content: r.data.reply, sender: 'ai' }]);
      } catch (err) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '⚠️ ' + (err.response?.data?.error || 'Something went wrong'),
          sender: 'ai',
        }]);
      } finally {
        setLoading(false);
      }
    } else {
      setMessages(prev => [...prev, { role: 'assistant', content, sender: 'owner' }]);
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); sendMessage(); };

  const reset = () => {
    setMessages([{ role: 'assistant', content: 'Hey there! 👋 How can I help you today?', sender: 'ai' }]);
    setSaved({});
    setInput('');
  };

  const saveToMemory = async (index) => {
    const ownerMsg = messages[index];
    const lastCustomer = [...messages].slice(0, index).reverse().find(m => m.sender === 'customer');
    try {
      const r = await api.post('/api/ai/learn', {
        ownerReply: ownerMsg.content,
        customerMessage: lastCustomer?.content || '',
      });
      const saved = r.data.saved;
      setSaved(prev => ({ ...prev, [index]: saved || '— nothing to save (no business fact found)' }));
    } catch {
      setSaved(prev => ({ ...prev, [index]: '⚠️ Could not save' }));
    }
  };

  return (
    <Layout>
      <div className="flex flex-col h-screen">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <Sparkles size={16} className="text-purple-600" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900 text-sm">AI Sales Agent Demo</h2>
              <p className="text-xs text-gray-400">See your AI handle real customer questions</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasProfile === false && (
              <Link
                to="/settings"
                className="flex items-center gap-1.5 text-xs bg-amber-50 border border-amber-200 text-amber-700 px-3 py-1.5 rounded-full hover:bg-amber-100 transition-colors font-medium"
              >
                <BookOpen size={11} /> Set up AI Profile first →
              </Link>
            )}
            <button
              onClick={reset}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-gray-200 text-gray-500 rounded-full hover:bg-gray-50 transition-colors"
            >
              <RotateCcw size={11} /> Reset
            </button>
          </div>
        </div>

        {/* Preset questions */}
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-purple-100 px-6 py-3">
          <p className="text-xs font-semibold text-purple-600 mb-2 uppercase tracking-wide">Try asking:</p>
          <div className="flex flex-wrap gap-2">
            {PRESET_QUESTIONS.map((q, i) => (
              <button
                key={i}
                onClick={() => { setMode('customer'); sendMessage(q); }}
                disabled={loading}
                className="text-xs px-3 py-1.5 bg-white border border-purple-100 text-gray-600 rounded-full hover:border-purple-300 hover:text-purple-700 hover:bg-purple-50 transition-all disabled:opacity-50 shadow-sm"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="bg-white border-b border-gray-50 px-6 py-2 flex gap-5 text-xs text-gray-400">
          <span className="flex items-center gap-1.5">
            <User size={11} className="text-gray-400" /> Customer
          </span>
          <span className="flex items-center gap-1.5">
            <Bot size={11} className="text-purple-500" />
            <span className="text-purple-600 font-medium">AI Agent</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Brain size={11} className="text-green-500" />
            <span className="text-green-600 font-medium">You (Owner override)</span>
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-gray-50">
          {messages.map((m, i) => (
            <div key={i} className={`flex flex-col ${m.sender === 'customer' ? 'items-start' : 'items-end'}`}>
              <div className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                m.sender === 'customer'
                  ? 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm'
                  : m.sender === 'ai'
                  ? 'bg-purple-600 text-white rounded-br-sm'
                  : 'bg-green-600 text-white rounded-br-sm'
              }`}>
                <p className={`text-xs font-semibold mb-1.5 ${
                  m.sender === 'customer' ? 'text-gray-400' :
                  m.sender === 'ai' ? 'text-purple-200' : 'text-green-200'
                }`}>
                  {m.sender === 'customer' ? 'Customer' : m.sender === 'ai' ? '✦ AI Agent' : 'You (Owner)'}
                </p>
                <p>{m.content}</p>
              </div>
              {m.sender === 'owner' && (
                <div className="mt-1.5 flex items-center gap-2">
                  {saved[i] ? (
                    <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                      <Brain size={11} /> Saved to AI memory: "{saved[i]}"
                    </span>
                  ) : (
                    <button
                      onClick={() => saveToMemory(i)}
                      className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-purple-600 border border-gray-200 hover:border-purple-200 hover:bg-purple-50 px-2.5 py-1 rounded-full transition-all"
                    >
                      <Brain size={11} /> Save to AI Memory
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex flex-col items-end">
              <div className="bg-purple-600 text-white px-4 py-3 rounded-2xl rounded-br-sm text-sm shadow-sm">
                <p className="text-xs font-semibold mb-1.5 text-purple-200">✦ AI Agent</p>
                <div className="flex gap-1 items-center h-4">
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Mode toggle + input */}
        <div className="bg-white border-t border-gray-100 px-5 py-3 space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 font-medium">Typing as:</span>
            <button
              onClick={() => setMode('customer')}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
                mode === 'customer' ? 'bg-gray-800 text-white' : 'border border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
            >
              <User size={11} /> Customer
            </button>
            <button
              onClick={() => setMode('owner')}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
                mode === 'owner' ? 'bg-green-600 text-white' : 'border border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
            >
              <Brain size={11} /> You (Owner)
            </button>
            {mode === 'owner' && (
              <span className="text-xs text-green-600 font-medium">AI won't respond — you're taking over</span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={
                mode === 'customer'
                  ? 'Ask something as a customer...'
                  : 'Type your reply as the owner...'
              }
              className={`flex-1 px-4 py-2.5 border rounded-full text-sm focus:outline-none focus:ring-2 transition-all bg-gray-50 focus:bg-white ${
                mode === 'owner'
                  ? 'border-green-300 focus:ring-green-400'
                  : 'border-gray-200 focus:ring-purple-400'
              }`}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className={`text-white px-5 py-2.5 rounded-full text-sm font-medium disabled:opacity-40 transition-colors ${
                mode === 'owner' ? 'bg-green-600 hover:bg-green-700' : 'bg-purple-600 hover:bg-purple-700'
              }`}
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
