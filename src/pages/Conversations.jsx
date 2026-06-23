import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import Layout from '../components/Layout';
import { RefreshCw, Search, MessageSquare, Flame, CheckCircle } from 'lucide-react';

const STATUS_PILL = {
  'New':           'bg-blue-100 text-blue-700',
  'Replied':       'bg-green-100 text-green-700',
  'Follow-up Due': 'bg-amber-100 text-amber-700',
  'Booked':        'bg-green-100 text-green-700',
  'Lost':          'bg-gray-100 text-gray-500',
};

const TEMP_PILL = {
  'Hot':  'bg-red-100 text-red-600',
  'Warm': 'bg-amber-100 text-amber-600',
  'Cold': 'bg-blue-100 text-blue-500',
};

const FILTERS = ['All', 'New', 'Replied', 'Follow-up Due', 'Booked', 'Lost'];

function avatarStyle(status, temperature) {
  if (status === 'Booked') return 'bg-green-100 text-green-600';
  if (temperature === 'Hot') return 'bg-red-100 text-red-500';
  if (temperature === 'Cold' || status === 'Lost') return 'bg-gray-100 text-gray-400';
  if (status === 'Follow-up Due') return 'bg-amber-100 text-amber-600';
  return 'bg-purple-100 text-purple-600';
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function ConvRow({ c, onClick }) {
  const isBooked = c.lead_status === 'Booked';
  const isHot = c.lead_temperature === 'Hot' && !isBooked;

  return (
    <li
      onClick={onClick}
      className={`px-5 py-4 flex items-center gap-4 cursor-pointer transition-colors ${
        isBooked ? 'hover:bg-green-50 bg-green-50/40' :
        isHot ? 'hover:bg-red-50/50' :
        'hover:bg-gray-50'
      }`}
    >
      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${avatarStyle(c.lead_status, c.lead_temperature)}`}>
        {(c.participant_name || '?')[0].toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-gray-900">{c.participant_name || 'Unknown'}</p>
          {isBooked && <CheckCircle size={13} className="text-green-500 shrink-0" />}
          {isHot && <Flame size={13} className="text-red-500 shrink-0" />}
        </div>
        <p className="text-xs text-gray-400 truncate mt-0.5">{c.last_message || 'No messages'}</p>
      </div>
      <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1.5">
          {c.lead_temperature && (
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TEMP_PILL[c.lead_temperature]}`}>
              {c.lead_temperature}
            </span>
          )}
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_PILL[c.lead_status || 'New']}`}>
            {c.lead_status || 'New'}
          </span>
        </div>
        <p className="text-xs text-gray-300">{timeAgo(c.last_message_at)}</p>
      </div>
    </li>
  );
}

export default function Conversations() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const load = () =>
    api.get('/api/dms/').then(r => setConversations(r.data.conversations || [])).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const sync = async () => {
    setSyncing(true);
    try { await api.post('/api/dms/sync'); load(); } finally { setSyncing(false); }
  };

  const filtered = conversations
    .filter(c => filter === 'All' || (c.lead_status || 'New') === filter)
    .filter(c => !search || (c.participant_name || '').toLowerCase().includes(search.toLowerCase()) || (c.last_message || '').toLowerCase().includes(search.toLowerCase()));

  const hotLeads = conversations.filter(c => c.lead_temperature === 'Hot' && c.lead_status !== 'Booked' && c.lead_status !== 'Lost');

  return (
    <Layout>
      <div className="p-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Conversations</h2>
            <p className="text-sm text-gray-400 mt-0.5">{conversations.length} total leads</p>
          </div>
          <button
            onClick={sync}
            disabled={syncing}
            className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Syncing...' : 'Sync DMs'}
          </button>
        </div>

        {/* Hot leads callout */}
        {hotLeads.length > 0 && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-5">
            <div className="flex items-center gap-2 mb-3">
              <Flame size={15} className="text-red-500" />
              <p className="text-sm font-bold text-red-700">Hot leads — reply now</p>
              <span className="text-xs bg-red-500 text-white rounded-full px-2 py-0.5 font-bold">{hotLeads.length}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {hotLeads.map(c => (
                <button
                  key={c.id}
                  onClick={() => navigate(`/conversations/${c.id}`)}
                  className="flex items-center gap-2 bg-white border border-red-200 rounded-full px-3 py-1.5 text-sm hover:bg-red-50 transition-colors"
                >
                  <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center text-red-500 text-xs font-bold">
                    {(c.participant_name || '?')[0].toUpperCase()}
                  </div>
                  <span className="font-medium text-gray-800">{c.participant_name}</span>
                  <span className="text-xs text-gray-400">{timeAgo(c.last_message_at)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search + filters */}
        <div className="space-y-3 mb-5">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or message..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 text-gray-700 placeholder-gray-400"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  filter === f ? 'bg-purple-600 text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                {f}
                {f !== 'All' && (
                  <span className={`ml-1.5 ${filter === f ? 'text-purple-200' : 'text-gray-300'}`}>
                    {conversations.filter(c => (c.lead_status || 'New') === f).length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
          {loading ? (
            <div className="flex items-center gap-2 text-gray-400 text-sm p-6">
              <RefreshCw size={14} className="animate-spin" /> Loading...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <MessageSquare size={36} className="text-gray-200 mx-auto mb-3" />
              <p className="text-sm font-medium text-gray-400">
                {search ? 'No conversations match your search' : 'No conversations yet'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {filtered.map(c => (
                <ConvRow key={c.id} c={c} onClick={() => navigate(`/conversations/${c.id}`)} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </Layout>
  );
}
