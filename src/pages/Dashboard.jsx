import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';
import Card from '../components/Card';
import api from '../lib/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const [assessments, setAssessments] = useState([]);
  const [chatCount, setChatCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      // Get user name from localStorage
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        if (mounted && user.name) setUserName(user.name);
      } catch {
        console.warn('No user in localStorage');
      }

      // Fetch assessments from working /history endpoint
      try {
        const response = await api.get('/history');
        if (mounted) {
          setAssessments(response.data.assessments || []);
        }
      } catch (err) {
        console.warn('History fetch error:', err.message);
      }

      // Fetch chat sessions count (optional)
      try {
        const chatResponse = await api.get('/chat/sessions');
        if (mounted) {
          setChatCount(chatResponse.data.sessions?.length || 0);
        }
      } catch (err) {
        console.warn('Chat sessions fetch error:', err.message);
      }

      if (mounted) setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  // ─── LOADING STATE ──────────────────────────────────────
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-pulse">⚕️</div>
          <p className="text-sub text-sm">Loading your health dashboard...</p>
        </div>
      </div>
    );
  }

  // ─── COMPUTE STATS FROM ASSESSMENTS ─────────────────────
  const hasAssessments = assessments.length > 0;
  const latest = hasAssessments ? assessments[0] : null;

  let daysSinceLast = null;
  if (latest && latest.created_at) {
    const delta = new Date() - new Date(latest.created_at);
    daysSinceLast = Math.max(0, Math.floor(delta / (1000 * 60 * 60 * 24)));
  }

  const avgRisk = hasAssessments
    ? Math.round(assessments.reduce((sum, a) => sum + (a.overall_risk || 0), 0) / assessments.length * 10) / 10
    : 0;

  let trend = 'stable';
  let trendChange = 0;
  if (assessments.length >= 2) {
    trendChange = Math.round((assessments[0].overall_risk - assessments[1].overall_risk) * 10) / 10;
    if (trendChange < -5) trend = 'improving';
    else if (trendChange > 5) trend = 'worsening';
  }

  // Trend chart data (last 7 assessments, oldest first)
  const trendData = assessments
    .slice(0, 7)
    .reverse()
    .map((a) => ({
      label: formatShortDate(a.created_at),
      overall: Math.round(a.overall_risk || 0),
      diabetes: Math.round(a.diabetes_risk || 0),
      heart: Math.round(a.heart_risk || 0),
      kidney: Math.round(a.kidney_risk || 0),
    }));

  const recentList = assessments.slice(0, 5);

  return (
    <>
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold">
          Welcome back, {userName?.split(' ')[0] || 'there'}! 👋
        </h1>
        <p className="text-sm text-sub mt-1">
          Here's your health overview {daysSinceLast !== null && `· Last assessed ${daysSinceLast} day${daysSinceLast === 1 ? '' : 's'} ago`}
        </p>
      </div>

      {/* EMPTY STATE */}
      {!hasAssessments && (
        <Card>
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🩺</div>
            <h2 className="font-display font-bold text-2xl mb-2">
              Ready for your first health assessment?
            </h2>
            <p className="text-sub max-w-md mx-auto mb-6">
              Run your first multi-disease prediction to see your personalised health insights, risk scores, and AI recommendations.
            </p>
            <button
              onClick={() => navigate('/predict')}
              className="bg-mint text-ink px-6 py-3 rounded-xl text-sm font-bold hover:bg-mint/90 transition shadow-lg shadow-mint/20"
            >
              🔍 Start First Assessment
            </button>
          </div>
        </Card>
      )}

      {/* DASHBOARD CONTENT */}
      {hasAssessments && (
        <>
          {/* STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              icon="📊"
              label="Total Assessments"
              value={assessments.length}
              color="#10d996"
            />
            <StatCard
              icon="📅"
              label="Last Assessment"
              value={daysSinceLast}
              suffix={daysSinceLast === 1 ? 'day ago' : 'days ago'}
              color="#7dd3fc"
              alert={daysSinceLast > 30}
            />
            <StatCard
              icon="📈"
              label="Average Risk"
              value={avgRisk}
              suffix="%"
              color={getRiskColor(avgRisk)}
            />
            <TrendCard trend={trend} change={trendChange} />
          </div>

          {/* LATEST ASSESSMENT + TREND CHART */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-4 mb-6">
            <Card title="Latest Assessment">
              <div className="text-center mb-4">
                <CircularGauge
                  value={latest.overall_risk || 0}
                  color={getRiskColor(latest.overall_risk || 0)}
                  size={140}
                />
                <div className="mt-3 text-sm text-sub">Overall Health Risk</div>
                <div className="text-[10px] text-muted mt-1">
                  {formatDate(latest.created_at)}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <DiseaseChip icon="🍭" label="Diabetes" value={latest.diabetes_risk || 0} />
                <DiseaseChip icon="❤️" label="Heart" value={latest.heart_risk || 0} />
                <DiseaseChip icon="🫘" label="Kidney" value={latest.kidney_risk || 0} />
              </div>
            </Card>

            <Card title={`Health Trend — Last ${trendData.length} Assessment${trendData.length === 1 ? '' : 's'}`}>
              {trendData.length >= 2 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="label" stroke="#92a39e" style={{ fontSize: '11px' }} />
                    <YAxis domain={[0, 100]} stroke="#92a39e" style={{ fontSize: '11px' }} />
                    <Tooltip
                      contentStyle={{
                        background: '#0c2217',
                        border: '1px solid rgba(16,217,150,0.3)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      labelStyle={{ color: '#10d996' }}
                    />
                    <Line type="monotone" dataKey="overall" stroke="#10d996" strokeWidth={3}
                      dot={{ fill: '#10d996', r: 4 }} name="Overall" />
                    <Line type="monotone" dataKey="diabetes" stroke="#ffb938" strokeWidth={2}
                      dot={{ fill: '#ffb938', r: 3 }} name="Diabetes" />
                    <Line type="monotone" dataKey="heart" stroke="#ff4f7b" strokeWidth={2}
                      dot={{ fill: '#ff4f7b', r: 3 }} name="Heart" />
                    <Line type="monotone" dataKey="kidney" stroke="#7dd3fc" strokeWidth={2}
                      dot={{ fill: '#7dd3fc', r: 3 }} name="Kidney" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-sub text-sm">
                  📊 Run at least 2 assessments to see your trend
                </div>
              )}
            </Card>
          </div>

          {/* QUICK ACTIONS */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <ActionCard
              icon="🔍"
              title="New Prediction"
              subtitle="Run new assessment"
              onClick={() => navigate('/predict')}
              color="mint"
            />
            <ActionCard
              icon="💬"
              title="VitaBot"
              subtitle={`${chatCount} chat${chatCount === 1 ? '' : 's'}`}
              onClick={() => navigate('/chatbot')}
              color="amber"
            />
            <ActionCard
              icon="📊"
              title="Analytics"
              subtitle="SHAP & insights"
              onClick={() => navigate('/analytics')}
              color="sky"
            />
            <ActionCard
              icon="👤"
              title="Profile"
              subtitle="Manage account"
              onClick={() => navigate('/profile')}
              color="violet"
            />
          </div>

          {/* RECENT ASSESSMENTS */}
          {recentList.length > 0 && (
            <Card title="Recent Assessments">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted border-b border-mint-dim">
                      <th className="pb-3 font-medium">#</th>
                      <th className="pb-3 font-medium">Date</th>
                      <th className="pb-3 font-medium text-right">Overall</th>
                      <th className="pb-3 font-medium text-right">🍭 Diabetes</th>
                      <th className="pb-3 font-medium text-right">❤️ Heart</th>
                      <th className="pb-3 font-medium text-right">🫘 Kidney</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentList.map((a) => (
                      <tr
                        key={a.id}
                        className="border-b border-mint-dim/30 hover:bg-ink-3 transition"
                      >
                        <td className="py-3 text-muted">#{a.id}</td>
                        <td className="py-3 text-sub">{formatDate(a.created_at)}</td>
                        <td className="py-3 text-right">
                          <span className="font-bold" style={{ color: getRiskColor(a.overall_risk || 0) }}>
                            {Math.round(a.overall_risk || 0)}%
                          </span>
                        </td>
                        <td className="py-3 text-right text-sub">{Math.round(a.diabetes_risk || 0)}%</td>
                        <td className="py-3 text-right text-sub">{Math.round(a.heart_risk || 0)}%</td>
                        <td className="py-3 text-right text-sub">{Math.round(a.kidney_risk || 0)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                onClick={() => navigate('/analytics')}
                className="mt-4 text-mint text-sm hover:underline"
              >
                View full analytics →
              </button>
            </Card>
          )}
        </>
      )}
    </>
  );
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

function getRiskColor(score) {
  if (score < 30) return '#4ade80';
  if (score < 70) return '#ffb938';
  return '#ff4f7b';
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleString('default', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return `${date.getDate()} ${date.toLocaleString('default', { month: 'short' })}`;
}

// ============================================================
// COMPONENTS
// ============================================================

function StatCard({ icon, label, value, suffix, color, alert }) {
  return (
    <div className={`bg-ink-2 border rounded-xl p-4 hover:border-mint transition ${
      alert ? 'border-amber/40' : 'border-mint-dim'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        {alert && (
          <span className="text-[10px] font-bold text-amber bg-amber/10 px-2 py-0.5 rounded-full">
            DUE
          </span>
        )}
      </div>
      <div className="font-display text-3xl font-bold leading-none" style={{ color }}>
        {value !== null ? value : '—'}
      </div>
      <div className="text-[11px] text-muted uppercase tracking-wider mt-2">
        {label} {suffix && <span className="normal-case">· {suffix}</span>}
      </div>
    </div>
  );
}

function TrendCard({ trend, change }) {
  const config = {
    improving: { icon: '📉', label: 'Improving', color: '#4ade80' },
    worsening: { icon: '📈', label: 'Worsening', color: '#ff4f7b' },
    stable: { icon: '➖', label: 'Stable', color: '#7dd3fc' },
  }[trend] || { icon: '➖', label: 'Stable', color: '#7dd3fc' };

  return (
    <div className="bg-ink-2 border border-mint-dim rounded-xl p-4 hover:border-mint transition">
      <div className="text-2xl mb-2">{config.icon}</div>
      <div className="font-display text-2xl font-bold" style={{ color: config.color }}>
        {config.label}
      </div>
      <div className="text-[11px] text-muted uppercase tracking-wider mt-2">
        Trend {change !== 0 && <span className="normal-case">· {change > 0 ? '+' : ''}{change}%</span>}
      </div>
    </div>
  );
}

function CircularGauge({ value, color, size = 140 }) {
  const strokeWidth = size / 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative inline-block" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={color} strokeWidth={strokeWidth}
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="font-display text-3xl font-bold" style={{ color }}>
          {Math.round(value)}
        </div>
        <div className="text-[9px] uppercase tracking-wider text-muted">
          /100
        </div>
      </div>
    </div>
  );
}

function DiseaseChip({ icon, label, value }) {
  const color = getRiskColor(value);
  return (
    <div className="bg-ink-3 border border-mint-dim rounded-lg p-2.5 text-center">
      <div className="text-lg mb-1">{icon}</div>
      <div className="font-display font-bold text-base" style={{ color }}>
        {Math.round(value)}%
      </div>
      <div className="text-[10px] text-muted uppercase tracking-wider">
        {label}
      </div>
    </div>
  );
}

function ActionCard({ icon, title, subtitle, onClick, color }) {
  const colorMap = {
    mint: 'border-mint hover:bg-mint-dim',
    amber: 'border-amber/40 hover:bg-amber/10',
    sky: 'border-sky/40 hover:bg-sky/10',
    violet: 'border-violet/40 hover:bg-violet/10',
  };
  return (
    <button
      onClick={onClick}
      className={`bg-ink-2 border-2 ${colorMap[color] || colorMap.mint} rounded-xl p-4 text-left transition group`}
    >
      <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <div className="font-display font-bold text-sm">{title}</div>
      <div className="text-xs text-muted mt-0.5">{subtitle}</div>
    </button>
  );
}