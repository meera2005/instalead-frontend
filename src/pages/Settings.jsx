import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const BUSINESS_TYPES = ['Photography', 'Coaching', 'Products / E-commerce', 'Fitness', 'Beauty & Wellness', 'Education', 'Other'];
const TONE_OPTIONS = ['casual & friendly', 'professional', 'warm & personal', 'energetic & fun'];

export default function Settings() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [igStatus, setIgStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState(false);
  const [connectBanner, setConnectBanner] = useState(
    searchParams.get('connected') === 'true' ? 'success' :
    searchParams.get('error') ? searchParams.get('error') : null
  );

  // AI Profile state
  const [profile, setProfile] = useState({
    business_name: '',
    business_type: '',
    services: '',
    tone: 'casual & friendly',
    faqs: '',
    escalation_rules: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  const load = () => {
    api.get('/api/meta/status').then(r => setIgStatus(r.data)).finally(() => setLoading(false));
    api.get('/api/ai/profile').then(r => {
      if (r.data && r.data.business_name) setProfile(p => ({ ...p, ...r.data }));
    });
    api.get('/api/ai/suggestions').then(r => setSuggestions(r.data.suggestions || []));
  };

  useEffect(() => { load(); }, []);

  const connectInstagram = async () => {
    const r = await api.get('/api/meta/connect');
    window.location.href = r.data.url;
  };

  const disconnect = async () => {
    if (!confirm('Disconnect your Instagram account?')) return;
    setDisconnecting(true);
    await api.post('/api/meta/disconnect');
    setIgStatus({ connected: false });
    setDisconnecting(false);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/api/ai/profile', profile);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } finally {
      setSavingProfile(false);
    }
  };

  const daysUntilExpiry = igStatus?.account?.token_expires_at
    ? Math.ceil((new Date(igStatus.account.token_expires_at) - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <Layout>
      <div className="p-8 max-w-2xl space-y-6">
        <h2 className="text-2xl font-bold text-gray-900">Settings</h2>

        {connectBanner === 'success' && (
          <div className="bg-green-50 border border-green-200 text-green-800 text-sm px-4 py-3 rounded-lg flex justify-between items-center">
            Instagram connected successfully!
            <button onClick={() => setConnectBanner(null)} className="text-green-500 hover:text-green-700">✕</button>
          </div>
        )}
        {connectBanner && connectBanner !== 'success' && (
          <div className="bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 rounded-lg flex justify-between items-center">
            Connection failed: {connectBanner}
            <button onClick={() => setConnectBanner(null)} className="text-red-400 hover:text-red-600">✕</button>
          </div>
        )}

        {/* Account */}
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Your Account</h3>
          <p className="text-sm text-gray-900 font-medium">{user?.name}</p>
          <p className="text-sm text-gray-400">{user?.email}</p>
        </div>

        {/* Instagram */}
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Instagram Connection</h3>
          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : igStatus?.connected ? (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold">
                  {igStatus.account.ig_username?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-gray-900">@{igStatus.account.ig_username}</p>
                  <p className="text-xs text-gray-400">
                    Connected {new Date(igStatus.account.connected_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              {daysUntilExpiry !== null && daysUntilExpiry <= 7 && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm px-3 py-2 rounded-md mb-4">
                  Token expires in {daysUntilExpiry} day{daysUntilExpiry !== 1 ? 's' : ''}. Reconnect soon.
                </div>
              )}
              <div className="flex gap-3">
                <button
                  onClick={connectInstagram}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Reconnect
                </button>
                <button
                  onClick={disconnect}
                  disabled={disconnecting}
                  className="px-4 py-2 border border-red-200 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  {disconnecting ? 'Disconnecting...' : 'Disconnect'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-500 mb-4">No Instagram account connected.</p>
              <button
                onClick={connectInstagram}
                className="bg-purple-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-purple-700"
              >
                Connect Instagram
              </button>
            </div>
          )}
        </div>

        {/* Knowledge Suggestions */}
        {suggestions.length > 0 && (
          <div className="bg-white border border-purple-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">AI Learned Something New</h3>
              <span className="text-xs bg-purple-600 text-white px-2 py-0.5 rounded-full font-bold">{suggestions.length}</span>
            </div>
            <p className="text-xs text-gray-400 mb-4">The AI noticed new info in your replies. Approve to add to your knowledge base, or reject to ignore.</p>
            <div className="space-y-3">
              {suggestions.map(s => (
                <div key={s.id} className="flex items-start gap-3 p-3 bg-purple-50 rounded-lg border border-purple-100">
                  <div className="flex-1">
                    <span className="text-xs font-semibold text-purple-600 uppercase">{s.category}</span>
                    {s.participant_name && (
                      <span className="text-xs text-gray-400 ml-2">from chat with {s.participant_name}</span>
                    )}
                    <p className="text-sm text-gray-800 mt-1">{s.suggestion}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() =>
                        api.post(`/api/ai/suggestions/${s.id}/resolve`, { action: 'approve' })
                          .then(() => setSuggestions(prev => prev.filter(x => x.id !== s.id)))
                      }
                      className="text-xs px-3 py-1 bg-green-600 text-white rounded-full hover:bg-green-700"
                    >
                      Add to profile
                    </button>
                    <button
                      onClick={() =>
                        api.post(`/api/ai/suggestions/${s.id}/resolve`, { action: 'reject' })
                          .then(() => setSuggestions(prev => prev.filter(x => x.id !== s.id)))
                      }
                      className="text-xs px-3 py-1 border border-gray-300 text-gray-500 rounded-full hover:bg-gray-50"
                    >
                      Ignore
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Profile */}
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">AI Sales Agent Profile</h3>
            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">NEW</span>
          </div>
          <p className="text-xs text-gray-400 mb-4">Train the AI with your business info so it can suggest replies in your voice.</p>

          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Business Name</label>
                <input
                  type="text"
                  value={profile.business_name}
                  onChange={e => setProfile(p => ({ ...p, business_name: e.target.value }))}
                  placeholder="e.g. Meera Photography"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Business Type</label>
                <select
                  value={profile.business_type}
                  onChange={e => setProfile(p => ({ ...p, business_type: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="">Select type...</option>
                  {BUSINESS_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Services & Pricing</label>
              <textarea
                value={profile.services}
                onChange={e => setProfile(p => ({ ...p, services: e.target.value }))}
                rows={4}
                placeholder={`List your services and prices. Example:\n- Wedding Photography: ₹25,000 (6 hours, 300 edited photos)\n- Engagement Shoot: ₹8,000 (2 hours, 100 photos)\n- Family Portraits: ₹5,000 (1 hour, 50 photos)`}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Tone & Style</label>
              <select
                value={profile.tone}
                onChange={e => setProfile(p => ({ ...p, tone: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              >
                {TONE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Common Questions & Answers</label>
              <textarea
                value={profile.faqs}
                onChange={e => setProfile(p => ({ ...p, faqs: e.target.value }))}
                rows={4}
                placeholder={`List Q&A that customers often ask. Example:\nQ: Do you travel outside the city?\nA: Yes! Travel within 50km is included. Beyond that, ₹10/km extra.\n\nQ: How long to get photos?\nA: 2-3 weeks for full gallery delivery.`}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Escalation Rules (optional)</label>
              <textarea
                value={profile.escalation_rules}
                onChange={e => setProfile(p => ({ ...p, escalation_rules: e.target.value }))}
                rows={2}
                placeholder={`When should the AI ask you to step in? Example:\n- Price negotiation above 20% discount\n- Custom packages or corporate bookings`}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-purple-600 text-white px-5 py-2 rounded-md text-sm font-medium hover:bg-purple-700 disabled:opacity-50 transition-colors"
              >
                {savingProfile ? 'Saving...' : 'Save AI Profile'}
              </button>
              {profileSaved && (
                <span className="text-sm text-green-600 font-medium">Saved! AI will use this for reply suggestions.</span>
              )}
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}
