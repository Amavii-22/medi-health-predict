import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import Card from '../components/Card';
import api from '../lib/api';

export default function StaffDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get('/admin/staff/overview');
        if (mounted) setData(res.data);
      } catch (err) {
        console.error('Staff dashboard error:', err);
        if (mounted) setError(err.response?.data?.error || 'Failed to load dashboard');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-5xl mb-3 animate-pulse">👨‍⚕️</div>
          <p className="text-sub text-sm">Loading staff portal...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <div className="text-center py-12">
          <div className="text-5xl mb-3">⚠️</div>
          <p className="text-rose text-sm mb-4">{error || 'No data available'}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-mint text-ink px-4 py-2 rounded-lg text-sm font-bold"
          >
            Retry
          </button>
        </div>
      </Card>
    );
  }

  // ✅ Match exact API response shape from staff_overview:
  // { staff, stats, highRiskPatients, trendData, recentAssessments }
  const {
    staff = {},
    stats = {},
    highRiskPatients = [],
    recentAssessments = [],
  } = data;

  const greeting = staff.name ? `Dr. ${staff.name.split(' ')[0]}` : 'Doctor';

  const riskPieData = [
    { name: 'Low Risk',  value: stats.lowRiskCount   || 0, color: '#84cc16' },
    { name: 'Moderate',  value: stats.moderateRiskCount || 0, color: '#f59e0b' },
    { name: 'High Risk', value: stats.highRiskCount   || 0, color: '#ef4444' },
  ].filter(d => d.value > 0);

  return (
    <>
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold">
          Welcome, {greeting} 👨‍⚕️
        </h1>
        <p className="text-sm text-sub mt-1">
          {staff.role ? staff.role.replace('_', ' ') : 'Healthcare Staff'}
          {staff.hospital && ` · ${staff.hospital}`}
        </p>
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon="👥" label="Total Patients"
          value={stats.totalPatients ?? 0}
          color="#10d996"
        />
        <StatCard
          icon="🚨" label="High Risk"
          value={stats.highRiskCount ?? 0}
          color="#ff4f7b"
          alert={(stats.highRiskCount ?? 0) > 0}
        />
        <StatCard
          icon="📊" label="Average Risk"
          value={`${stats.averageRisk ?? 0}%`}
          color={getRiskColor(stats.averageRisk ?? 0)}
        />
        <StatCard
          icon="📋" label="Total Assessments"
          value={stats.totalAssessments ?? 0}
          color="#7dd3fc"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon="📈" label="Moderate Risk"
          value={stats.moderateRiskCount ?? 0}
          color="#ffb938"
        />
        <StatCard
          icon="✅" label="Low Risk"
          value={stats.lowRiskCount ?? 0}
          color="#4ade80"
        />
        <StatCard
          icon="📅" label="This Week"
          value={stats.assessmentsThisWeek ?? 0}
          color="#a78bfa"
        />
        <StatCard
          icon="🔍" label="Pending Reviews"
          value={stats.pendingReviews ?? 0}
          color="#f59e0b"
          alert={(stats.pendingReviews ?? 0) > 0}
        />
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Risk Distribution Pie */}
        <Card title="🥧 Patient Risk Distribution">
          {riskPieData.length === 0 ? (
            <div className="text-center py-10 text-sub">
              <div className="text-4xl mb-2">📊</div>
              <p className="text-xs">No assessment data yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={riskPieData}
                  cx="50%" cy="50%"
                  labelLine={false}
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {riskPieData.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#0c2217',
                    border: '1px solid rgba(16,217,150,0.3)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Risk Distribution Bar */}
        <Card title="📊 Risk Levels Breakdown">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={[
                { name: 'Low',      count: stats.lowRiskCount      || 0, fill: '#84cc16' },
                { name: 'Moderate', count: stats.moderateRiskCount || 0, fill: '#f59e0b' },
                { name: 'High',     count: stats.highRiskCount     || 0, fill: '#ef4444' },
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" stroke="#92a39e" style={{ fontSize: '11px' }} />
              <YAxis stroke="#92a39e" style={{ fontSize: '11px' }} />
              <Tooltip
                contentStyle={{
                  background: '#0c2217',
                  border: '1px solid rgba(16,217,150,0.3)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* HIGH RISK PATIENTS */}
      <Card title={`🚨 High Risk Patients (${highRiskPatients.length})`} className="mb-6">
        {highRiskPatients.length === 0 ? (
          <div className="text-center py-8 text-sage">
            <div className="text-4xl mb-2">✅</div>
            <p className="text-sm font-semibold">No high-risk patients currently</p>
            <p className="text-xs text-sub mt-1">All monitored patients are at acceptable risk levels</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-mint-dim">
                  <th className="pb-3 font-medium">Patient</th>
                  <th className="pb-3 font-medium">Email</th>
                  <th className="pb-3 font-medium">Disease</th>
                  <th className="pb-3 font-medium text-right">Risk</th>
                  <th className="pb-3 font-medium text-right">Last Assessed</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {highRiskPatients.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-mint-dim/30 hover:bg-ink-3 transition cursor-pointer"
                    onClick={() => navigate(`/staff/patients/${p.id}`)}
                  >
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-rose/20 text-rose text-xs font-bold flex items-center justify-center">
                          {(p.name || '?').charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium">{p.name || '—'}</span>
                      </div>
                    </td>
                    <td className="py-3 text-sub text-xs">{p.email || '—'}</td>
                    <td className="py-3 text-xs">
                      <span className="bg-rose/10 text-rose px-2 py-0.5 rounded-full font-medium">
                        {p.disease || '—'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <span className="font-bold text-rose">{p.risk}%</span>
                    </td>
                    <td className="py-3 text-right text-xs text-sub">{p.lastAssessed || '—'}</td>
                    <td className="py-3 text-right">
                      <span className="text-mint text-xs hover:underline">View →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* RECENT ASSESSMENTS */}
      <Card title="📋 Recent Assessments" className="mb-6">
        {recentAssessments.length === 0 ? (
          <div className="text-center py-8 text-sub">
            <div className="text-4xl mb-2">📋</div>
            <p className="text-sm">No assessments yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentAssessments.map((a) => (
              <div
                key={a.id}
                onClick={() => navigate(`/staff/patients/${a.patient_id}`)}
                className="flex items-center justify-between bg-ink-3 hover:bg-ink-2 border border-mint-dim rounded-lg p-3 cursor-pointer transition"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className="w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0"
                    style={{
                      backgroundColor: `${getRiskColor(a.risk)}20`,
                      color: getRiskColor(a.risk),
                    }}
                  >
                    {(a.patient || '?').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium truncate">{a.patient || '—'}</div>
                    <div className="text-[11px] text-muted">{a.date || '—'}</div>
                  </div>
                </div>
                <div className="text-right ml-3 flex-shrink-0">
                  <div className="font-bold text-sm" style={{ color: getRiskColor(a.risk) }}>
                    {a.risk}%
                  </div>
                  <div className="text-[10px] text-muted">{getRiskLabel(a.risk)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* QUICK ACTIONS */}
      <Card title="⚡ Quick Actions">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <ActionButton
            icon="🩺" label="New Clinical Assessment"
            desc="Run prediction for a patient"
            onClick={() => navigate('/predict')}
          />
          <ActionButton
            icon="👥" label="View All Patients"
            desc="Search and manage patients"
            onClick={() => navigate('/staff/patients')}
          />
          <ActionButton
            icon="📄" label="Export Reports"
            desc="Download patient PDFs"
            onClick={() => navigate('/settings')}
          />
        </div>
      </Card>
    </>
  );
}

// ============================================================
// HELPERS
// ============================================================

function getRiskColor(score) {
  if (!score || score < 30) return '#84cc16';
  if (score < 70) return '#f59e0b';
  return '#ef4444';
}

function getRiskLabel(score) {
  if (!score || score < 30) return 'LOW';
  if (score < 70) return 'MODERATE';
  return 'HIGH';
}

function StatCard({ icon, label, value, color, alert }) {
  return (
    <div className={`bg-ink-2 border rounded-xl p-4 hover:border-mint transition ${
      alert ? 'border-rose/40 animate-pulse' : 'border-mint-dim'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        {alert && (
          <span className="text-[10px] font-bold text-rose bg-rose/10 px-2 py-0.5 rounded-full">!</span>
        )}
      </div>
      <div className="font-display text-2xl font-bold leading-none" style={{ color }}>
        {value}
      </div>
      <div className="text-[11px] text-muted uppercase tracking-wider mt-2">{label}</div>
    </div>
  );
}

function ActionButton({ icon, label, desc, onClick }) {
  return (
    <button
      onClick={onClick}
      className="bg-ink-3 hover:bg-ink-2 border border-mint-dim hover:border-mint rounded-lg p-4 text-left transition group"
    >
      <div className="text-3xl mb-2">{icon}</div>
      <div className="font-bold text-sm group-hover:text-mint transition">{label}</div>
      <div className="text-[11px] text-muted mt-1">{desc}</div>
    </button>
  );
}