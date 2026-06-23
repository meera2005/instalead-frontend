import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import Layout from '../components/Layout';
import {
  MessageSquare, TrendingUp, Calendar, CheckCircle, XCircle,
  Sparkles, ArrowRight, RefreshCw, AlertTriangle, Lightbulb,
  ThumbsUp, Info, BarChart2, Flame, Bot
} from 'lucide-react';

const STATUS_CONFIG = {
  'New':           { color: 'text-blue-600',   bg: 'bg-blue-50',   icon: MessageSquare },
  'Replied':       { color: 'text-green-600',  bg: 'bg-green-50',  icon: CheckCircle },
  'Follow-up Due': { color: 'text-amber-600',  bg: 'bg-amber-50',  icon: Calendar },
  'Booked':        { color: 'text-purple-600', bg: 'bg-purple-50', icon: TrendingUp },
  'Lost':          { color: 'text-gray-400',   bg: 'bg-gray-50',   icon: XCircle },
};

const PILL = {
  'New':           'bg-blue-100 text-blue-700',
  'Replied':       'bg-green-100 text-green-700',
  'Follow-up Due': 'bg-amber-100 text-amber-700',
  'Booked':        'bg-green-100 text-green-700',
  'Lost':          'bg-gray-100 text-gray-500',
};

const INSIGHT_CONFIG = {
  warning: { icon: AlertTriangle, bg: 'bg-red-50',    border: 'border-red-100',    icon_color: 'text-red-500',    title_color: 'text-red-700'    },
  tip:     { icon: Lightbulb,    bg: 'bg-amber-50',   border: 'border-amber-100',  icon_color: 'text-amber-500',  title_color: 'text-amber-700'  },
  success: { icon: ThumbsUp,     bg: 'bg-green-50',   border: 'border-green-100',  icon_color: 'text-green-500',  title_color: 'text-green-700'  },
  info:    { icon: Info,         bg: 'bg-blue-50',    border: 'border-blue-100',   icon_color: 'text-blue-500',   title_color: 'text-blue-700'   },
};

function avatarStyle(status, temperature) {
  if (status === 'Booked') return 'bg-green-100 text-green-600';
  if (temperature === 'Hot') return 'bg-red-100 text-red-500';
  if (status === 'Lost' || temperature === 'Cold') return 'bg-gray-100 text-gray-400';
  if (status === 'Follow-up Due') return 'bg-amber-100 text-amber-600';
  return 'bg-purple-100 text-purple-600';
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [igStatus, setIgStatus] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [insights, setInsights] = useState([]);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [insightsLoaded, setInsightsLoaded] = useState(false);

  const load = () =>
    Promise.all([api.get('/api/meta/status'), api.get('/api/dms/')])
      .then(([igRes, dmsRes]) => {
        setIgStatus(igRes.data);
        setConversations(dmsRes.data.conversations || []);
      })
      .finally(() => setLoading(false));

  const loadInsights = () => {
    setLoadingInsights(true);
    api.get('/api/ai/insights')
      .then(r => { setInsights(r.data.insights || []); setInsightsLoaded(true); })
      .catch(() => {})
      .finally(() => setLoadingInsights(false));
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    // Auto-load insights after conversations load
    if (!loading) loadInsights();
  }, [loading]);

  const sync = async () => {
    setSyncing(true);
    try { await api.post('/api/dms/sync'); load(); } finally { setSyncing(false); }
  };

  const connectInstagram = async () => {
    const r = await api.get('/api/meta/connect');
    window.location.href = r.data.url;
  };

  const counts = conversations.reduce((acc, c) => {
    const s = c.lead_status || 'New';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});

  const total = conversations.length;
  const booked = counts['Booked'] || 0;
  const conversionRate = total ? Math.round((booked / total) * 100) : 0;
  const hotCount = conversations.filter(c => c.lead_temperature === 'Hot' && c.lead_status !== 'Booked' && c.lead_status !== 'Lost').length;
  const aiAnalyzed = conversations.filter(c => c.lead_temperature).length;

  if (loading) return (
    <Layout>
      <div className="p-8 flex items-center gap-2 text-gray-400 text-sm">
        <RefreshCw size={14} className="animate-spin" /> Loading...
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="p-8 max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Your Business Dashboard</h2>
            <p className="text-sm text-gray-400 mt-0.5">AI-powered lead management for your Instagram</p>
          </div>
          <button onClick={sync} disabled={syncing} className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 transition-all shadow-sm">
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Syncing...' : 'Sync DMs'}
          </button>
        </div>

        {/* Instagram banner */}
        {!igStatus?.connected && (
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100 rounded-xl p-5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-900 text-sm">Connect your Instagram account</p>
              <p className="text-xs text-gray-500 mt-0.5">Start receiving and managing DM leads automatically</p>
            </div>
            <button onClick={connectInstagram} className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors whitespace-nowrap">
              Connect Instagram
            </button>
          </div>
        )}

        {igStatus?.connected && (
          <div className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-3 shadow-sm">
            <div className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-sm shrink-0">
              {igStatus.account.ig_username?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-900">@{igStatus.account.ig_username}</p>
              <p className="text-xs text-gray-400">Connected · Token expires {new Date(igStatus.account.token_expires_at).toLocaleDateString()}</p>
            </div>
            <span className="text-xs bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-medium">Live</span>
          </div>
        )}

        {/* AI activity strip */}
        {total > 0 && (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-purple-600 text-white rounded-xl p-4 flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
                <Bot size={18} className="text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold">{aiAnalyzed}</p>
                <p className="text-xs text-purple-200 mt-0.5">AI analyzed leads</p>
              </div>
            </div>
            <div className="bg-red-500 text-white rounded-xl p-4 flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
                <Flame size={18} className="text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold">{hotCount}</p>
                <p className="text-xs text-red-200 mt-0.5">Hot leads right now</p>
              </div>
            </div>
            <div className="bg-green-600 text-white rounded-xl p-4 flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
                <TrendingUp size={18} className="text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold">{conversionRate}%</p>
                <p className="text-xs text-green-200 mt-0.5">Conversion rate</p>
              </div>
            </div>
          </div>
        )}

        {/* Pipeline stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {['New', 'Replied', 'Follow-up Due', 'Booked', 'Lost'].map(status => {
            const cfg = STATUS_CONFIG[status];
            const Icon = cfg.icon;
            return (
              <div key={status} onClick={() => navigate('/conversations')} className="bg-white border border-gray-100 rounded-xl p-4 cursor-pointer hover:shadow-md transition-all">
                <div className={`w-8 h-8 rounded-lg ${cfg.bg} flex items-center justify-center mb-3`}>
                  <Icon size={16} className={cfg.color} />
                </div>
                <p className="text-2xl font-bold text-gray-900">{counts[status] || 0}</p>
                <p className="text-xs text-gray-400 mt-0.5 font-medium">{status}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent conversations */}
          <div className="lg:col-span-2 bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 text-sm">Recent Conversations</h3>
              <button onClick={() => navigate('/conversations')} className="text-xs text-purple-600 hover:text-purple-700 flex items-center gap-1 font-medium">
                View all <ArrowRight size={12} />
              </button>
            </div>
            {conversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageSquare size={32} className="text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">No conversations yet. Sync your DMs to get started.</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-50">
                {conversations.slice(0, 6).map(c => {
                  const isBooked = c.lead_status === 'Booked';
                  return (
                    <li
                      key={c.id}
                      onClick={() => navigate(`/conversations/${c.id}`)}
                      className={`px-5 py-3.5 flex items-center gap-3 cursor-pointer transition-colors ${isBooked ? 'bg-green-50/40 hover:bg-green-50' : 'hover:bg-gray-50'}`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${avatarStyle(c.lead_status, c.lead_temperature)}`}>
                        {(c.participant_name || '?')[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium text-gray-900 truncate">{c.participant_name || 'Unknown'}</p>
                          {isBooked && <CheckCircle size={12} className="text-green-500 shrink-0" />}
                          {c.lead_temperature === 'Hot' && !isBooked && <Flame size={12} className="text-red-500 shrink-0" />}
                        </div>
                        <p className="text-xs text-gray-400 truncate mt-0.5">{c.last_message || 'No messages'}</p>
                      </div>
                      {c.lead_status && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${PILL[c.lead_status]}`}>
                          {c.lead_status}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Quick actions */}
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900 text-sm px-1">Quick Actions</h3>
            <div onClick={() => navigate('/demo')} className="bg-white border border-gray-100 rounded-xl p-4 cursor-pointer hover:shadow-md transition-all group">
              <div className="w-9 h-9 bg-purple-50 rounded-lg flex items-center justify-center mb-3">
                <Sparkles size={18} className="text-purple-600" />
              </div>
              <p className="text-sm font-semibold text-gray-900">Try AI Demo</p>
              <p className="text-xs text-gray-400 mt-1">See how the AI handles customer questions</p>
              <span className="text-xs text-purple-600 font-medium mt-2 flex items-center gap-1 group-hover:gap-2 transition-all">
                Open demo <ArrowRight size={11} />
              </span>
            </div>
            <div onClick={() => navigate('/conversations')} className="bg-white border border-gray-100 rounded-xl p-4 cursor-pointer hover:shadow-md transition-all group">
              <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center mb-3">
                <MessageSquare size={18} className="text-blue-500" />
              </div>
              <p className="text-sm font-semibold text-gray-900">Manage Leads</p>
              <p className="text-xs text-gray-400 mt-1">Reply to DMs and track your pipeline</p>
              <span className="text-xs text-blue-500 font-medium mt-2 flex items-center gap-1 group-hover:gap-2 transition-all">
                Go to conversations <ArrowRight size={11} />
              </span>
            </div>
          </div>
        </div>

        {/* AI Business Insights */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-purple-50 rounded-lg flex items-center justify-center">
                <BarChart2 size={14} className="text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 text-sm">AI Business Insights</h3>
                <p className="text-xs text-gray-400">What the AI learned from your conversations</p>
              </div>
            </div>
            <button
              onClick={loadInsights}
              disabled={loadingInsights}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-purple-200 text-purple-600 rounded-full hover:bg-purple-50 disabled:opacity-50 transition-colors font-medium"
            >
              <RefreshCw size={11} className={loadingInsights ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {loadingInsights && (
            <div className="px-5 py-10 text-center">
              <Sparkles size={28} className="text-purple-300 mx-auto mb-3 animate-pulse" />
              <p className="text-sm text-gray-400">AI is reading your conversations...</p>
            </div>
          )}

          {!loadingInsights && insightsLoaded && insights.length === 0 && (
            <div className="px-5 py-8 text-center text-sm text-gray-400">
              Not enough conversations to generate insights yet.
            </div>
          )}

          {!loadingInsights && insights.length > 0 && (
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {insights.map((insight, i) => {
                const cfg = INSIGHT_CONFIG[insight.type] || INSIGHT_CONFIG.info;
                const Icon = cfg.icon;
                return (
                  <div key={i} className={`${cfg.bg} ${cfg.border} border rounded-xl p-4`}>
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 shrink-0 ${cfg.icon_color}`}>
                        <Icon size={16} />
                      </div>
                      <div>
                        <p className={`text-sm font-semibold ${cfg.title_color}`}>{insight.title}</p>
                        <p className="text-xs text-gray-600 mt-1 leading-relaxed">{insight.body}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
